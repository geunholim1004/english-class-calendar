"use strict";
/* =====================================================================
   허브 마스터 · 👥 계정 관리 + 📥 자동 신청함
   - 달력 계정 (english-class-access/users.json): 목록 · 역할 바꾸기 · 새 아이디 만들어 주기(등록 코드) · 다시 초대 · 삭제
   - 승인 대기: 카톡 링크로 연 신청(D.pendingApps) + 자동 신청함(english-class-inbox 이슈) + 첫 로그인 전 계정
   - 자동 신청함: 신청자가 신청 글쓰기만 되는 열쇠로 암호화된 신청을 이슈로 남김 (마스터만 해독)
     장난 대책: 초대 코드 · 확인 계산(작업 증명) · 함정 칸 · 최소 작성 시간 · 기기당 하루 3건 · 의심 표시 · 한 번에 거절 · 접수 끄기 · 열쇠 교체
   - 설정 잠금: 평소 잠김 → 마스터 비밀번호 확인 후 1분간 열림 · 바꾸기 전 확인 창 · 초대 코드 30초 되돌리기
   ===================================================================== */
const INBOX_REPO = "english-class-inbox", SHARE = "english-class-share", TTOKKEY = "eng-class-teacher-token";
const POW_BITS = 16, DEVKEY = "eng-hub-dev", SENTKEY = "eng-hub-sent", JOINKEY = "eng-hub-join";
const ACC = {loaded:false, users:[], uSha:null, cfg:null, cfgSha:null, issues:[], err:"", unlocked:false, lockT:null, prevCode:null, undoT:null, seg:"all"};
const teacherTok = () => { try { return localStorage.getItem(TTOKKEY) || ""; } catch(e) { return ""; } };
const codeGen = () => { const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; return Array.from(rnd(8), n => A[n % A.length]).join(""); };
const joinGen = () => { const W = ["SUN","MOON","STAR","SKY","TREE","LEAF","WAVE","RAIN"]; return W[rnd(1)[0] % W.length] + "-" + (1000 + (new Uint16Array(rnd(2).buffer)[0] % 9000)); };

/* ---------- 열쇠 감추기 (공개 저장소에 그대로 두지 않음) ---------- */
const OBK = utf8e("ecc-inbox-v1");
const obf = t => b64e(utf8e(t).map((c, i) => c ^ OBK[i % OBK.length])).split("").reverse().join("");
const deobf = s => { try { return utf8d(b64d(String(s).split("").reverse().join("")).map((c, i) => c ^ OBK[i % OBK.length])); } catch(e) { return ""; } };

/* ---------- 작업 증명: 신청 1건마다 휴대폰이 잠깐 계산 ---------- */
function lead0(buf){ const u = new Uint8Array(buf); let n = 0; for (const b of u){ if (b === 0){ n += 8; continue; } n += Math.clz32(b) - 24; break; } return n; }
async function powOk(s, n){ return lead0(await crypto.subtle.digest("SHA-256", utf8e(s + ":" + n))) >= POW_BITS; }
async function powSolve(s, onTick){ for (let n = 0; ; n++){ if (await powOk(s, n)) return n; if (n % 2000 === 0 && onTick) onTick(n); } }
const devId = () => { try { let d = localStorage.getItem(DEVKEY); if (!d){ d = b64e(rnd(9)).replace(/[^A-Za-z0-9]/g, "").slice(0, 10); localStorage.setItem(DEVKEY, d); } return d; } catch(e) { return "x"; } };

/* ---------- 신청함 API (신청함 열쇠 사용) ---------- */
const inboxTok = () => ACC.cfg && ACC.cfg.tok ? deobf(ACC.cfg.tok) : "";
async function inboxApi(path, opt, tok){
  const r = await fetch(`https://api.github.com/repos/${owner()}/${INBOX_REPO}${path}`, Object.assign({headers:{Accept:"application/vnd.github+json", Authorization:"Bearer " + (tok || inboxTok()), "Content-Type":"application/json"}, cache:"no-store"}, opt || {}));
  if (!r.ok) throw new Error("신청함 HTTP " + r.status);
  return r.status === 204 ? null : r.json();
}

/* ---------- 불러오기 ---------- */
async function loadAcc(){
  try {
    const [ug, cg, pg, ig] = await Promise.all([ghGet(ACCESS, "users.json"), ghGet(ACCESS, "hub/inbox.json"), ghGet(SHARE, "profiles.json").catch(() => ({})), ghGet(SHARE, "interviews.json").catch(() => ({}))]);
    try { const ng = await ghGet(SHARE, "nicknames.json"); ACC.nick = (ng.data && ng.data.users) || {}; } catch(e) { ACC.nick = ACC.nick || {}; }
    ACC.prof = (pg.data && pg.data.users) || {}; ACC.iv = Object.assign({slots:[], books:[]}, ig.data || {});
    ACC.users = ((ug.data && ug.data.users) || []).filter(u => u && ID_RE.test(u.id || "")); ACC.uSha = ug.sha;
    ACC.cfg = cg.data; ACC.cfgSha = cg.sha; ACC.err = "";
    ACC.issues = [];
    if (inboxTok()){
      try {
        const list = await inboxApi(`/issues?state=open&per_page=100&t=${Date.now()}`);
        for (const it of list){
          if (it.pull_request) continue;
          let b; try { b = JSON.parse(it.body || ""); } catch(e) { ACC.issues.push({num: it.number, bad: true, at: it.created_at}); continue; }
          let o = null; try { o = await unseal(String(b.s || "")); } catch(e) {}
          const pw = b.s ? await powOk(String(b.s), b.n) : false;
          ACC.issues.push({num: it.number, o, pow: pw, dev: String(b.d || "").slice(0, 16), at: it.created_at, bad: !o});
        }
      } catch(e) { ACC.err = "신청함을 읽지 못했어요 (" + e.message + "). 열쇠를 확인해 주세요."; }
    }
  } catch(e) { ACC.err = e.message; }
  ACC.loaded = true; renderAcc();
}
function renderAcc(){ const el = $("acctCard"); if (el) el.outerHTML = acctCard(); }

/* ---------- 승인 대기 모으기 ---------- */
function waitApps(){
  const code = D.settings.inviteCode || "";
  const fromLink = (D.pendingApps || []).map(o => ({o, via:"link", key: o.id + "|" + o.at}));
  const devCount = {}; ACC.issues.forEach(i => { devCount[i.dev] = (devCount[i.dev] || 0) + 1; });
  const fromBox = ACC.issues.map(i => ({o: i.o, via:"auto", num: i.num, pow: i.pow, dev: devCount[i.dev] || 1, bad: i.bad, at: i.at,
    codeOk: !!(i.o && code && i.o.code === code)}));
  return fromLink.concat(fromBox);
}
const isSus = w => w.via === "auto" && (w.bad || !w.codeOk || !w.pow || w.dev >= 3);

/* ---------- 카드 ---------- */
function acctCard(){
  if (!ACC.loaded) return `<div class="card" id="acctCard"><h2>👥 계정 관리</h2><div class="empty">불러오는 중…</div></div>`;
  const act = ACC.users.filter(u => u.status === "active"), inv = ACC.users.filter(u => u.status !== "active");
  const W = waitApps(), sus = W.filter(isSus), cfg = ACC.cfg || {}, on = !!(cfg.on && cfg.tok), code = D.settings.inviteCode || "";
  const role = u => u.role === "student" ? "student" : "teacher";
  const L2 = ACC.seg === "all" ? act : act.filter(u => role(u) === ACC.seg);
  const hubAcc = accounts.filter(a => !ACC.users.some(u => u.id === a.id));
  const d = ACC.unlocked ? "" : "disabled";
  const regText = `[영어 수업 허브] 아래 링크에서 선생님/학생 등록을 해 주세요.\nPlease sign up here:\n${hubUrl()}${code ? "#join=" + code : ""}`;
  return `<div class="card" id="acctCard">
    <div class="acct-h"><h2>👥 계정 관리</h2><span style="flex:1"></span><button class="sm" data-act="accNew">＋ 새 아이디 만들어 주기</button></div>
    <div class="cnt"><span>🧑‍🏫 선생님 <b>${act.filter(u => role(u) === "teacher").length}</b></span><span>🎓 학생 <b>${act.filter(u => role(u) === "student").length}</b></span><span>⏳ 승인 대기 <b>${W.length}</b></span><span>✉ 첫 로그인 전 <b>${inv.length}</b></span></div>
    ${ACC.err ? `<p class="hint bad">${esc(ACC.err)}</p>` : ""}
    ${teacherTok() ? "" : `<p class="hint bad">⚠ 이 기기에 <b>사용자 토큰</b>이 없어 새 아이디·다시 초대는 못 해요. 수업 달력 ⚙ 설정 → 사용자 관리에서 한 번 넣어 주세요.</p>`}

    <div class="inbox ${ACC.unlocked ? "open" : ""}">
      <div class="r lockr">${ACC.unlocked
        ? `<b>🔓 설정 변경 중</b><span class="hint" style="margin:0">1분 동안 아무것도 안 하면 다시 잠겨요</span><button class="ghost sm" data-act="accLock" style="margin-left:auto">🔒 다시 잠그기</button>`
        : `<b>🔒 잠겨 있어요</b><span class="hint" style="margin:0">실수로 바뀌지 않게 보기만 돼요</span><button class="ghost sm" data-act="accUnlock" style="margin-left:auto">🔓 설정 바꾸기</button>`}</div>
      <div class="r"><span class="k">📥 자동 접수</span><button class="sw ${on ? "on" : ""}" data-act="accSw" aria-label="자동 접수" ${d} ${cfg.tok ? "" : "disabled"}></button><b>${!cfg.tok ? "신청함 연결 전 (지금은 카톡 링크로만 받아요)" : on ? "신청 받는 중" : "잠시 멈춤 (새 신청은 카톡 링크로만)"}</b></div>
      <div class="r"><span class="k">🔑 초대 코드</span>${code ? `<span class="code">${esc(code)}</span>` : `<span class="muted">아직 없음</span>`}<button class="ghost sm" data-act="accCode" ${d}>${code ? "바꾸기" : "만들기"}</button>${ACC.undoT ? `<button class="sm" data-act="accCodeUndo">↩ 되돌리기</button>` : ""}<span class="hint" style="margin:0">등록 링크에 들어가요 · 코드가 맞아야 자동으로 떠요</span></div>
      <div class="r"><span class="k">🔗 신청함</span>${cfg.tok ? `<span class="tag">✓ 연결됨 · ${INBOX_REPO} (신청 글쓰기만)</span>` : `<span class="tag gray">연결 안 됨</span>`}<button class="ghost sm" data-act="accTok" ${d}>${cfg.tok ? "열쇠 바꾸기" : "열쇠 넣기"}</button></div>
    </div>

    <div class="sec">⏳ 승인 대기 ${W.length + inv.length ? `<span class="n">${W.length + inv.length}</span>` : ""}<span style="flex:1"></span>${sus.length ? `<button class="sm danger" data-act="accRejSus">⚠ 의심 신청 ${sus.length}건 모두 거절</button>` : ""}<button class="ghost sm" data-act="accReload">↻</button></div>
    ${W.map(w => waitItem(w)).join("")}
    ${inv.map(u => `<div class="item"><div class="hd"><b>${role(u) === "teacher" ? "🧑‍🏫" : "🎓"} ${esc(u.name || u.id)} <span class="muted mono" style="font-weight:400">@${esc(u.id)}</span></b><span class="tag blue">✉ 첫 로그인 전</span></div>
      <div class="meta">초대함 ${esc(fmtIso(u.invitedAt))} · 등록 코드로 아직 비밀번호를 정하지 않았어요</div>
      <div class="btns"><button class="ghost sm" data-act="accReinv" data-id="${esc(u.id)}">💬 새 코드로 다시 보내기</button><button class="sm danger" data-act="accDel" data-id="${esc(u.id)}">삭제</button></div></div>`).join("")}
    ${W.length + inv.length ? "" : `<div class="empty">승인할 신청이 없어요${on ? " · 새 신청은 여기에 자동으로 떠요" : ""}</div>`}
    <details style="margin-top:6px"><summary class="hint" style="cursor:pointer">카톡으로 받은 신청·알림 링크 붙여넣기</summary>
      <textarea id="pasteLink" rows="2" placeholder="https://…/hub.html#apply=…"></textarea>
      <div class="btns"><button class="sm" data-act="openPasted">열기</button></div></details>

    ${profCards()}
    <div class="sec">✅ 사용 중인 계정 <span class="hint" style="margin:0;font-weight:400">(수업 달력 계정)</span></div>
    <div class="seg" style="margin:6px 0 0">${[["all","전체"],["teacher","🧑‍🏫 선생님"],["student","🎓 학생"]].map(([k, n]) => `<button data-act="accSeg" data-k="${k}" class="${ACC.seg === k ? "on" : ""}">${n}</button>`).join("")}</div>
    ${L2.map(u => `<div class="urow"><div class="av ${role(u) === "teacher" ? "t" : "s"}">${esc(String(u.name || u.id).trim().charAt(0).toUpperCase())}</div>
      <div class="nm"><b>${esc(u.name || u.id)} <span class="mono muted" style="font-weight:400;font-size:12.5px">@${esc(u.id)}</span>${nickOf(u.id) ? ` <span class="nicktag" title="AI 코치가 부르는 이름">🏷 ${esc(nickOf(u.id))}</span>` : ""}</b><div class="meta">등록 ${esc(fmtIso(u.registeredAt))}</div></div>
      <div class="act"><select data-change="accRole" data-id="${esc(u.id)}" aria-label="역할"><option value="teacher" ${role(u) === "teacher" ? "selected" : ""}>🧑‍🏫 선생님</option><option value="student" ${role(u) === "student" ? "selected" : ""}>🎓 학생</option></select>
      <button class="ghost sm ab" data-act="accNick" data-id="${esc(u.id)}" title="닉네임(AI 코치가 부르는 이름) 정하기">🏷️<span>닉네임</span></button><button class="ghost sm ab" data-act="accRen" data-id="${esc(u.id)}" title="로그인 아이디 바꾸기">✏️<span>아이디 변경</span></button><button class="ghost sm ab" data-act="accReinv" data-id="${esc(u.id)}" title="비밀번호 초기화 (새 등록 코드 보내기)">🔑<span>비번 초기화</span></button><button class="ghost sm ab del" data-act="accDel" data-id="${esc(u.id)}" title="계정 삭제">🗑️<span>삭제</span></button></div></div>`).join("") || `<div class="empty">계정이 없어요</div>`}
    ${hubAcc.length ? `<div class="hint">허브 회원 ${hubAcc.length}명은 👥 인력풀 탭에서 관리해요.</div>` : ""}
    <div class="btns"><button class="ghost sm" data-act="shareText" data-text="${esc(regText)}">💬 등록 링크 보내기${code ? " (초대 코드 포함)" : ""}</button><a class="btn ghost sm" href="./">🗓 수업 달력 열기</a></div>
  </div>`;
}
// 달력에서 "시작하기"를 마친 학생 → 매칭 대기
function profCards(){
  const P = ACC.prof || {}, ids = Object.keys(P); if (!ids.length) return "";
  const G = {opic:"🎓 OPIc", biz:"💼 비즈니스", daily:"☕ 일상", travel:"✈ 여행", kids:"🧒 자녀"}, D7 = ["월","화","수","목","금","토","일"];
  const slots = a => { const by = {}; (a || []).forEach(k => { const [d, hm] = k.split("-"); (by[d] = by[d] || []).push(hm); }); return Object.keys(by).sort().map(d => D7[d] + " " + by[d].sort()[0] + "~").join(" · "); };
  return `<div class="sec">🤝 매칭 대기 <span class="hint" style="margin:0;font-weight:400">(달력에서 시작하기를 마친 학생)</span></div>` + ids.map(id => { const p = P[id], bk = (ACC.iv.books || []).find(b => b.student === id && b.status !== "cancel"), s = bk && (ACC.iv.slots || []).find(x => x.id === bk.slot);
    return `<div class="item"><div class="hd"><b>🎓 ${esc(p.name || id)} <span class="muted mono" style="font-weight:400">@${esc(id)}</span></b><span>${p.ai && p.ai.done ? `<span class="tag violet">AI ${esc(p.ai.done.lv)}</span>` : `<span class="tag gray">레벨 테스트 전</span>`}${bk ? `<span class="tag ${bk.status === "ok" ? "" : "warn"}">인터뷰 ${s ? esc(s.at.slice(5)) : ""} ${bk.status === "ok" ? "확정" : "대기"}</span>` : ""}</span></div>
      <div class="meta">${esc([G[p.goal] || "", p.goal === "opic" ? "목표 " + p.level : "", `${p.len || 25}분 · 주 ${p.per || 1}회`, p.budget ? "$" + p.budget + "/회" : "", "가능 " + slots(p.slots)].filter(Boolean).join(" · "))}</div>
      <div class="meta">📞 ${esc(p.tel || "-")} · 저장 ${esc(p.savedAt || "")}</div></div>`; }).join("");
}
const fmtIso = s => { if (!s) return "—"; const d = new Date(s); if (isNaN(d)) return String(s); const p = kst(d); return `${p.month}/${p.day} ${p.hour}:${p.minute}`; };
function waitItem(w){
  const o = w.o || {}, p = o.profile || {}, role = o.role === "teacher" ? "teacher" : "student", key = w.via === "auto" ? "i" + w.num : "l" + (D.pendingApps || []).findIndex(x => x.id + "|" + x.at === w.key);
  const flags = (w.via === "auto" ? `<span class="tag blue">📥 자동 접수</span>` : `<span class="tag gray">💬 카톡 링크</span>`) +
    (w.via === "auto" ? (w.bad ? `<span class="tag bad">⚠ 열 수 없는 신청</span>` : (w.codeOk ? `<span class="tag">🔑 초대 코드 ✓</span>` : `<span class="tag bad">⚠ 초대 코드 없음</span>`) + (w.pow ? `<span class="tag">🛡 확인 계산 ✓</span>` : `<span class="tag bad">⚠ 확인 계산 실패</span>`) + (w.dev >= 3 ? `<span class="tag bad">⚠ 같은 기기 ${w.dev}건</span>` : "")) : "");
  return `<div class="item wait${isSus(w) ? " sus" : ""}"><div class="hd"><b>${role === "teacher" ? "🧑‍🏫" : "🎓"} ${esc(p.name || "(이름 없음)")} <span class="muted mono" style="font-weight:400">@${esc(o.id || "?")}</span></b><span class="tag warn">신청 ${esc(o.at ? String(o.at).slice(5) : fmtIso(w.at))}</span></div>
    <div class="meta">${esc([p.contact ? "연락처 있음" : "연락처 없음", role === "teacher" ? (p.rate ? "희망 $" + p.rate + "/회" : "") : (p.budget ? "예산 $" + p.budget + "/회" : ""), (p.slots || []).length ? (p.slots || []).length + "시간 가능" : ""].filter(Boolean).join(" · "))}</div>
    <div class="flags">${flags}</div>
    <div class="btns">${w.bad ? "" : `<button class="sm" data-act="accOpen" data-k="${key}">✓ 보고 승인</button>`}<button class="sm danger" data-act="accRej" data-k="${key}">거절</button></div></div>`;
}

/* ---------- 신청 열기 · 승인 · 거절 ---------- */
function findWait(key){ return waitApps().find(w => (w.via === "auto" ? "i" + w.num : "l" + (D.pendingApps || []).findIndex(x => x.id + "|" + x.at === w.key)) === key); }
function accOpen(key){ const w = findWait(key); if (!w || !w.o) return; w.o._src = w.via === "auto" ? {num: w.num} : {link: w.key}; showApplication(w.o); }
async function finishApp(o){
  if (!o || !o._src) return;
  if (o._src.num) { try { await inboxApi(`/issues/${o._src.num}`, {method:"PATCH", body: JSON.stringify({state:"closed"})}); } catch(e) { toast("신청함 정리 실패: " + e.message); } ACC.issues = ACC.issues.filter(i => i.num !== o._src.num); }
  if (o._src.link){ D.pendingApps = (D.pendingApps || []).filter(x => x.id + "|" + x.at !== o._src.link); await save([], "pending app done"); }
  renderAcc();
}
async function accRej(key, b){
  if (b.dataset.arm !== "1"){ b.dataset.arm = "1"; b.textContent = "정말 거절?"; return; }
  const w = findWait(key); if (!w) return;
  const o = w.o || {}; o._src = w.via === "auto" ? {num: w.num} : {link: w.key};
  if (w.o) D.inbox.push({id: uid("I"), at: nowStamp(), text: `${(o.profile || {}).name || o.id} 등록 신청 거절`});
  await finishApp(o); toast("거절했어요");
}
async function accRejSus(){
  const S = waitApps().filter(isSus);
  confirmSheet(`⚠ 의심 신청 ${S.length}건을 거절할까요?`, "초대 코드가 없거나, 확인 계산이 틀렸거나, 같은 기기에서 3건 이상 온 신청이에요. 거절하면 신청함에서 닫혀요.", "모두 거절", true, async () => {
    for (const w of S){ try { await inboxApi(`/issues/${w.num}`, {method:"PATCH", body: JSON.stringify({state:"closed"})}); } catch(e) {} }
    ACC.issues = ACC.issues.filter(i => !S.some(w => w.num === i.num)); renderAcc(); toast(`의심 신청 ${S.length}건을 거절했어요`);
  });
}

/* ---------- 달력 계정: 새로 만들기 · 다시 초대 · 역할 · 삭제 ---------- */
const inviteMsg = (u, code) => `[영어 수업] ${u.name}님, ${u.role === "student" ? "학생" : "선생님"} 계정을 만들었어요 🎉\n아이디: ${u.id}\n등록 코드: ${code}\n아래 링크를 열고 등록 코드와 새 비밀번호를 넣으면 끝나요.\n${siteUrl()}#invite=${u.id}`;
async function saveUsers(msg){ ACC.uSha = await ghPut(ACCESS, "users.json", {users: ACC.users}, msg, ACC.uSha); }
function accNew(){
  if (!teacherTok()) return toast("수업 달력 ⚙ 설정에서 사용자 토큰을 먼저 넣어 주세요");
  openSheet(`<h2>＋ 새 아이디 만들어 주기</h2>
    <p class="hint">아이디와 <b>등록 코드</b>(임시 비밀번호)를 만들어 카톡으로 보내요. 받은 사람이 링크를 열어 등록 코드와 새 비밀번호를 넣으면 바로 쓸 수 있어요.</p>
    <div class="row2"><div><label>아이디</label><input id="naId" placeholder="예: sarah.k" autocapitalize="none"></div><div><label>이름</label><input id="naName" placeholder="예: Sarah"></div></div>
    <label>역할</label><select id="naRole"><option value="teacher">🧑‍🏫 선생님</option><option value="student">🎓 학생</option></select>
    <div id="naTrackW" style="display:none"><label>AI 코치 연습 <small>학생 · 나중에 바꿀 수 있어요</small></label><select id="naTrack"><option value="general">💬 일반 회화 (관심사는 학생이 처음 접속할 때 골라요)</option><option value="opic">🎓 OPIc 시험 준비</option></select></div>
    <div class="btns"><button class="ghost" data-act="close">취소</button><button data-act="accMake" style="flex:1">✓ 만들고 안내 메시지 받기</button></div><div class="hint bad" id="naMsg"></div>`);
  $("naRole").onchange = () => { $("naTrackW").style.display = $("naRole").value === "student" ? "" : "none"; };
}
async function accMake(){
  const id = String($("naId").value || "").trim().toLowerCase(), name = $("naName").value.trim() || id, role = $("naRole").value === "student" ? "student" : "teacher", out = $("naMsg");
  if (!ID_RE.test(id)) return out.textContent = "아이디는 영문 소문자·숫자·. - _ 2–20자예요.";
  out.className = "hint"; out.textContent = "만드는 중…";
  try {
    const [ug, mg] = await Promise.all([ghGet(ACCESS, "users.json"), ghGet(ACCESS, "master.json")]);
    ACC.users = (ug.data && ug.data.users) || []; ACC.uSha = ug.sha;
    if (ACC.users.some(u => u.id === id) || accounts.some(a => a.id === id) || (mg.data && mg.data.id === id)) throw new Error("이미 쓰이는 아이디예요.");
    const code = codeGen(), u = {id, name, role, box: await lockBox(teacherTok(), code), status: "invited", invitedAt: new Date().toISOString(), by: "master"};
    ACC.users.push(u); await saveUsers(`Invite user: ${id}`);
    if (role === "student" && $("naTrack").value === "opic"){
      try { const sg = await ghGet(SHARE, "coach-interests.json"); const o = sg.data && sg.data.users ? sg.data : {users:{}};
        o.users[id] = {track:"opic", level:"IM2", interests:[], opic:["home","park","cafe","music","movies","walk","trip_kr"], updatedAt: new Date().toISOString(), by: "master"};
        await ghPut(SHARE, "coach-interests.json", o, `Coach interests: ${id} by master`, sg.sha); } catch(e) {}
    }
    D.inbox.push({id: uid("I"), at: nowStamp(), text: `${name}(${id}) ${role === "student" ? "학생" : "선생님"} 아이디 만들어 줌`}); save([], `make ${id}`);
    const text = inviteMsg(u, code);
    openSheet(`<h2>✓ 아이디를 만들었어요</h2><p class="hint">아래 메시지를 카톡으로 보내세요. 등록 코드는 지금만 보여요.</p><textarea readonly rows="7">${esc(text)}</textarea>
      <div class="btns"><button data-act="shareText" data-text="${esc(text)}">💬 카카오톡으로 보내기</button><button class="ghost" data-act="copyText" data-text="${esc(text)}">복사</button><button class="ghost" data-act="close">닫기</button></div>`);
    renderAcc();
  } catch(e) { out.className = "hint bad"; out.textContent = e.message; }
}
function accReinv(id){
  const u = ACC.users.find(x => x.id === id); if (!u) return;
  if (!teacherTok()) return toast("수업 달력 ⚙ 설정에서 사용자 토큰을 먼저 넣어 주세요");
  const go = async () => {
    try { const code = codeGen(); const ug = await ghGet(ACCESS, "users.json"); ACC.users = (ug.data && ug.data.users) || []; ACC.uSha = ug.sha;
      const x = ACC.users.find(y => y.id === id); if (!x) throw new Error("계정을 찾을 수 없어요");
      x.box = await lockBox(teacherTok(), code); x.status = "invited"; x.invitedAt = new Date().toISOString(); delete x.registeredAt;
      await saveUsers(`Re-invite user: ${id}`); renderAcc();
      const text = inviteMsg(x, code);
      openSheet(`<h2>🔑 새 등록 코드를 만들었어요</h2><textarea readonly rows="7">${esc(text)}</textarea><div class="btns"><button data-act="shareText" data-text="${esc(text)}">💬 카카오톡으로 보내기</button><button class="ghost" data-act="copyText" data-text="${esc(text)}">복사</button><button class="ghost" data-act="close">닫기</button></div>`);
    } catch(e) { toast(e.message); }
  };
  if (u.status === "active") confirmSheet(`🔑 ${esc(u.name || u.id)}님 비밀번호를 초기화할까요?`, `지금 비밀번호로는 <b>더 이상 로그인할 수 없게</b> 돼요. 새 등록 코드를 카톡으로 보내면 새 비밀번호를 정할 수 있어요.`, "초기화하고 코드 만들기", true, go);
  else go();
}
function accRole(id, v, sel){
  const u = ACC.users.find(x => x.id === id); if (!u) return;
  const nv = v === "student" ? "student" : "teacher";
  confirmSheet(`${esc(u.name || u.id)}님을 ${nv === "student" ? "🎓 학생" : "🧑‍🏫 선생님"}으로 바꿀까요?`, "바꾸면 그 사람이 다음에 사이트를 열 때부터 새 역할로 보여요. 대기 중인 변경 요청도 새 역할로 맞춰요.", "바꾸기", false, async () => {
    try { const ug = await ghGet(ACCESS, "users.json"); ACC.users = (ug.data && ug.data.users) || []; ACC.uSha = ug.sha;
      const x = ACC.users.find(y => y.id === id); if (x){ x.role = nv; await saveUsers(`Change role: ${id} -> ${nv}`); }
      try { const rg = await ghGet(SHARE, "requests.json"); const L = (rg.data && rg.data.requests) || []; let ch = false;
        L.forEach(r => { if (r.by === id && r.status === "pending" && r.byKind !== nv){ r.byKind = nv; ch = true; } }); if (ch) await ghPut(SHARE, "requests.json", {requests: L}, `Role change: pending requests of ${id} -> ${nv}`, rg.sha); } catch(e) {}
      toast("역할을 바꿨어요"); renderAcc();
    } catch(e) { toast(e.message); }
  }, () => { sel.value = nv === "student" ? "teacher" : "student"; });
}
function accDel(id, b){
  if (b.dataset.arm !== "1"){ b.dataset.arm = "1"; b.textContent = "정말 삭제?"; return; }
  (async () => { try { const ug = await ghGet(ACCESS, "users.json"); ACC.users = ((ug.data && ug.data.users) || []).filter(u => u.id !== id); ACC.uSha = ug.sha;
    await saveUsers(`Remove user: ${id}`); toast("삭제했어요"); renderAcc(); } catch(e) { toast(e.message); } })();
}

/* ---------- 아이디 바꾸기 (마스터 비밀번호 확인) ----------
   달력 계정: access/users.json + share(requests·코치 기록·관심사·AI 한도) 를 새 아이디로 옮김
   허브 회원: hub/accounts.json · keys · 인력풀 · 매칭 · 장부 · 회원 화면 파일
   옛 아이디는 renamedFrom 에 남겨, 로그인해 있던 사람은 다음에 열 때 자동으로 새 아이디로 바뀜 */
const SPECIAL_IDS = ["edward1004", "uihee"];
async function masterPwOk(pw){ try { const mg = await ghGet(ACCESS, "master.json", false); await unlockBox(mg.data.box, pw); return true; } catch(e) { return false; } }
async function idTaken(nid){
  const [ug, ag, mg] = await Promise.all([ghGet(ACCESS, "users.json"), ghGet(ACCESS, "hub/accounts.json"), ghGet(ACCESS, "master.json")]);
  const U = (ug.data && ug.data.users) || [], A = (ag.data && ag.data.accounts) || [];
  return U.some(u => u.id === nid || (u.renamedFrom || []).includes(nid)) || A.some(a => a.id === nid || (a.renamedFrom || []).includes(nid)) || (mg.data && mg.data.id === nid) || (D && D.people.some(p => p.id === nid));
}
function renameSheet(kind, old, name){
  openSheet(`<h2>✏ 아이디 바꾸기 · ${esc(name || old)}</h2>
    <p class="hint">지금 아이디 <b class="mono">@${esc(old)}</b> → 새 아이디로 바꿔요. 비밀번호·기록·${kind === "cal" ? "변경 요청·AI 코치 기록·관심사" : "매칭·결제 기록"}은 그대로 옮겨져요.<br>바꾼 뒤에는 <b>새 아이디로 로그인</b>해야 해요 (이미 로그인해 있던 기기는 다음에 열 때 자동으로 바뀌어요).</p>
    ${SPECIAL_IDS.includes(old) ? `<p class="hint bad">⚠ ${esc(old)} 는 AI 코치 특별 설정(무제한·OPIc 기본값)이 아이디에 묶여 있어요. 바꾸면 그 설정은 새 아이디에서 다시 정해야 해요.</p>` : ""}
    <label>새 아이디 <small>영문 소문자·숫자·. - _ 2–20자</small></label><input id="rnNew" autocapitalize="none" autocomplete="off" value="">
    <label>마스터 비밀번호</label><input id="rnPw" type="password" autocomplete="current-password">
    <div class="btns"><button class="ghost" data-act="close">취소</button><button data-act="accRenGo" data-kind="${kind}" data-id="${esc(old)}" style="flex:1">확인하고 바꾸기</button></div><div class="hint" id="rnMsg"></div>`);
  setTimeout(() => $("rnNew") && $("rnNew").focus(), 50);
}
async function accRenGo(kind, old){
  const nid = String($("rnNew").value || "").trim().toLowerCase(), out = $("rnMsg"); out.className = "hint bad";
  if (!ID_RE.test(nid)) return out.textContent = "아이디는 영문 소문자·숫자·. - _ 2–20자예요.";
  if (nid === old) return out.textContent = "지금 아이디와 같아요.";
  out.className = "hint"; out.textContent = "확인 중…";
  if (!(await masterPwOk($("rnPw").value))){ out.className = "hint bad"; return out.textContent = "마스터 비밀번호가 맞지 않아요."; }
  if (await idTaken(nid)){ out.className = "hint bad"; return out.textContent = "이미 쓰이는 아이디예요 (예전에 쓰던 아이디 포함)."; }
  out.textContent = "옮기는 중… 창을 닫지 마세요.";
  try { if (kind === "cal") await renameCal(old, nid); else await renameHub(old, nid);
    D.inbox.push({id: uid("I"), at: nowStamp(), text: `아이디 변경 ${old} → ${nid}`}); await save([], `rename ${old} -> ${nid}`);
    const text = `[영어 수업] 아이디가 바뀌었어요\n예전: ${old}\n새 아이디: ${nid}\n비밀번호는 그대로예요. 다음부터 새 아이디로 로그인하세요.\n${kind === "cal" ? siteUrl() : hubUrl()}`;
    openSheet(`<h2>✓ 아이디를 바꿨어요</h2><p class="hint">@${esc(old)} → <b>@${esc(nid)}</b></p><textarea readonly rows="6">${esc(text)}</textarea>
      <div class="btns"><button data-act="shareText" data-text="${esc(text)}">💬 카카오톡으로 알려 주기</button><button class="ghost" data-act="close">닫기</button></div>`);
    if (kind === "cal") loadAcc(); else renderMaster();
  } catch(e) { out.className = "hint bad"; out.textContent = "실패: " + e.message + " (다시 시도해도 안전해요)"; }
}
async function renameCal(old, nid){
  const ug = await ghGet(ACCESS, "users.json"), U = (ug.data && ug.data.users) || [], u = U.find(x => x.id === old);
  if (!u) throw new Error("계정을 찾을 수 없어요");
  u.id = nid; u.renamedFrom = [...new Set([...(u.renamedFrom || []), old])]; u.renamedAt = new Date().toISOString();
  ACC.uSha = await ghPut(ACCESS, "users.json", {users: U}, `Rename user: ${old} -> ${nid}`, ug.sha); ACC.users = U;
  // 공유 저장소의 기록들 (실패해도 계정 변경은 유지)
  const tryDo = async f => { try { await f(); } catch(e) { console.warn(e); } };
  await tryDo(async () => { const g = await ghGet(SHARE, "requests.json"); if (!g.data) return; let ch = false;
    (g.data.requests || []).forEach(r => { if (r.by === old){ r.by = nid; ch = true; } if (r.decidedBy === old){ r.decidedBy = nid; ch = true; } if (r.undoReq && r.undoReq.by === old){ r.undoReq.by = nid; ch = true; } });
    if (ch) await ghPut(SHARE, "requests.json", g.data, `Rename ${old} -> ${nid}: requests`, g.sha); });
  await tryDo(async () => { const g = await ghGet(SHARE, "coach-interests.json"); if (!g.data || !g.data.users || !g.data.users[old]) return;
    g.data.users[nid] = g.data.users[old]; delete g.data.users[old]; await ghPut(SHARE, "coach-interests.json", g.data, `Rename ${old} -> ${nid}: interests`, g.sha); });
  await tryDo(async () => { const g = await ghGet(SHARE, "coach-limits.json"); if (!g.data) return; let ch = false;
    if (g.data.people && g.data.people[old] !== undefined){ g.data.people[nid] = g.data.people[old]; delete g.data.people[old]; ch = true; }
    if (Array.isArray(g.data.unlimited) && g.data.unlimited.includes(old)){ g.data.unlimited = g.data.unlimited.map(x => x === old ? nid : x); ch = true; }
    if (ch) await ghPut(SHARE, "coach-limits.json", g.data, `Rename ${old} -> ${nid}: limits`, g.sha); });
  await tryDo(async () => { const f = id => "coach-" + id + ".json", g = await ghGet(SHARE, f(old)); if (!g.data) return;
    const n = await ghGet(SHARE, f(nid)); await ghPut(SHARE, f(nid), g.data, `Rename ${old} -> ${nid}: coach record`, n.sha); await ghDel(SHARE, f(old), `Rename ${old} -> ${nid}: remove old coach record`); });
}
async function renameHub(old, nid){
  const ag = await ghGet(ACCESS, "hub/accounts.json"); accounts = (ag.data && ag.data.accounts) || []; aSha = ag.sha;
  const a = accounts.find(x => x.id === old); if (a){ a.id = nid; a.renamedFrom = [...new Set([...(a.renamedFrom || []), old])]; }
  if (keys[old]){ keys[nid] = keys[old]; delete keys[old]; }
  const p = person(old); if (p) p.id = nid;
  D.matches.forEach(m => { if (m.sid === old) m.sid = nid; if (m.tid === old) m.tid = nid; });
  D.ledger.forEach(l => { if (l.sid === old) l.sid = nid; if (l.tid === old) l.tid = nid; });
  delete D.pageHash[old]; delete D.pageHash[nid];
  await save(["keys","accounts"], `rename ${old} -> ${nid}`);
  try { await ghDel(ACCESS, `hub/p/${old}.json`, `Hub: remove page ${old} (renamed)`); } catch(e) {}
}

/* ---------- 확인 창 · 잠금 ---------- */
let cfCancel = null;
function confirmSheet(title, body, okText, danger, onOk, onCancel){
  cfCancel = onCancel || null;
  openSheet(`<h2>${title}</h2><div style="font-size:14px">${body}</div><div class="btns"><button class="ghost" data-act="cfNo">취소</button><button class="${danger ? "danger" : ""}" data-act="cfYes" style="flex:1">${okText}</button></div>`);
  confirmSheet.ok = onOk;
}
function touchLock(){ clearTimeout(ACC.lockT); ACC.lockT = setTimeout(() => { ACC.unlocked = false; renderAcc(); toast("🔒 설정을 다시 잠갔어요"); }, 60000); }
function accUnlock(){
  openSheet(`<h2>🔓 신청 받기 설정 바꾸기</h2><p class="hint">자동 접수·초대 코드·신청함 열쇠를 바꿀 수 있게 1분 동안 열어요. 마스터 비밀번호를 한 번 더 입력하세요.</p>
    <input id="ulPw" type="password" autocomplete="current-password"><div class="btns"><button class="ghost" data-act="close">취소</button><button data-act="accUnlockGo" style="flex:1">열기</button></div><div class="hint bad" id="ulMsg"></div>`);
  setTimeout(() => $("ulPw") && $("ulPw").focus(), 50);
}
async function accUnlockGo(){
  const pw = $("ulPw").value; $("ulMsg").textContent = "확인 중…";
  try { const mg = await ghGet(ACCESS, "master.json", false); await unlockBox(mg.data.box, pw); }
  catch(e) { $("ulMsg").textContent = "비밀번호가 맞지 않아요."; return; }
  closeSheet(); ACC.unlocked = true; touchLock(); renderAcc();
}
const guard = () => { if (!ACC.unlocked){ toast("🔒 먼저 ‘설정 바꾸기’로 열어 주세요"); return false; } touchLock(); return true; };
async function saveCfg(next, msg){ ACC.cfgSha = await ghPut(ACCESS, "hub/inbox.json", next, msg, ACC.cfgSha); ACC.cfg = next; }

function accSw(){
  if (!guard()) return; const cfg = ACC.cfg || {}; if (!cfg.tok) return;
  if (cfg.on) confirmSheet("📥 자동 접수를 멈출까요?", "멈추는 동안 새 신청은 승인 대기에 자동으로 뜨지 않고, 신청자에게 <b>카톡 링크로 보내 달라</b>는 안내가 나가요.<br>이미 들어온 신청은 그대로 남아요.", "멈추기", true,
    async () => { try { await saveCfg({...cfg, on:false, at: new Date().toISOString()}, "Hub inbox: off"); toast("자동 접수를 멈췄어요"); renderAcc(); } catch(e) { toast(e.message); } });
  else (async () => { try { await saveCfg({...cfg, on:true, at: new Date().toISOString()}, "Hub inbox: on"); toast("신청을 다시 받아요"); renderAcc(); } catch(e) { toast(e.message); } })();
}
async function setCode(code, msg){
  D.settings.inviteCode = code; await save([], msg);
  if (ACC.cfg) await saveCfg({...ACC.cfg, codeHash: await sha(code), at: new Date().toISOString()}, "Hub inbox: invite code");
}
function accCode(){
  if (!guard()) return; const old = D.settings.inviteCode || "";
  const go = async () => { try { const nc = joinGen(); ACC.prevCode = old; await setCode(nc, "invite code");
      clearTimeout(ACC.undoT); ACC.undoT = setTimeout(() => { ACC.undoT = null; ACC.prevCode = null; renderAcc(); }, 30000);
      renderAcc(); toast(old ? "새 초대 코드 · 30초 안에 되돌릴 수 있어요" : "초대 코드를 만들었어요"); } catch(e) { toast(e.message); } };
  if (!old) return go();
  confirmSheet("🔑 초대 코드를 바꿀까요?", `지금 코드 <span class="code">${esc(old)}</span> 가 들어간 등록 링크는 <b>더 이상 자동 접수되지 않아요</b> (⚠ 초대 코드 없음으로 떠요).<br>이미 링크를 받은 사람에게는 새 링크를 다시 보내야 해요. 장난 신청이 들어올 때만 바꾸는 게 좋아요.`, "새 코드로 바꾸기", true, go);
}
async function accCodeUndo(){ if (!ACC.prevCode) return; try { await setCode(ACC.prevCode, "invite code undo"); } catch(e) { return toast(e.message); } ACC.prevCode = null; clearTimeout(ACC.undoT); ACC.undoT = null; renderAcc(); toast("예전 코드로 되돌렸어요"); }

function accTok(){
  if (!guard()) return; const has = !!(ACC.cfg && ACC.cfg.tok), word = has ? "열쇠 바꾸기" : "열쇠 넣기";
  openSheet(`<h2>🔗 신청함 ${word}</h2>
    ${has ? `<p style="font-size:14px">열쇠를 바꾸면 <b>예전 열쇠는 바로 못 쓰게</b> 돼요. 장난 신청이 계속되거나 열쇠가 새어 나간 것 같을 때만 바꾸세요. (예전 열쇠는 GitHub에서도 지워 주세요)</p>` : ""}
    <p class="hint">GitHub에서 <b>${INBOX_REPO}</b> 저장소 하나만, 권한은 <b>Issues: Read and write</b> 하나만 준 토큰을 붙여넣으세요. 이 열쇠는 감춰서 저장되고, 신청자가 신청 글을 남길 때만 쓰여요.</p>
    <input id="tkIn" placeholder="github_pat_…" autocomplete="off"><div class="hint" id="tkChk"></div>
    <label>확인하려면 <b>${word}</b> 라고 입력하세요</label><input id="tkW" autocomplete="off">
    <div class="btns"><button class="ghost" data-act="close">취소</button><button id="tkSave" data-act="accTokSave" style="flex:1" disabled>권한 확인하고 저장</button></div><div class="hint" id="tkMsg"></div>`);
  const chk = () => { const v = $("tkIn").value.trim(), okF = /^github_pat_[A-Za-z0-9_]{20,}$/.test(v);
    $("tkChk").className = "hint " + (v ? (okF ? "ok" : "bad") : ""); $("tkChk").textContent = !v ? "" : okF ? "✓ 형식 OK" : "github_pat_ 로 시작하는 토큰이 아니에요";
    $("tkSave").disabled = !(okF && $("tkW").value.trim() === word); };
  $("tkIn").oninput = $("tkW").oninput = chk;
}
async function accTokSave(){
  const tok = $("tkIn").value.trim(), out = $("tkMsg"); out.className = "hint"; out.textContent = "권한 확인 중…"; $("tkSave").disabled = true;
  const H = {Accept:"application/vnd.github+json", Authorization:"Bearer " + tok};
  try {
    const r1 = await fetch(`https://api.github.com/repos/${owner()}/${INBOX_REPO}`, {headers: H});
    if (!r1.ok) throw new Error(`이 열쇠로 ${INBOX_REPO} 저장소를 열 수 없어요 (저장소 이름·선택을 확인하세요).`);
    for (const rp of [priv(), SHARE, ACCESS]){ const r = await fetch(`https://api.github.com/repos/${owner()}/${rp}`, {headers: H}); if (r.ok && rp !== ACCESS) throw new Error(`권한이 너무 넓어요: ${rp} 까지 열려요. ${INBOX_REPO} 하나만 고른 토큰을 만들어 주세요.`); }
    const w = await fetch(`https://api.github.com/repos/${owner()}/${ACCESS}/contents/hub/inbox.json`, {method:"PUT", headers:{...H, "Content-Type":"application/json"}, body: JSON.stringify({message:"permission check", content:"", sha:"0000000000000000000000000000000000000000"})});
    if (w.status === 409 || w.status === 422) throw new Error(`권한이 너무 넓어요: ${ACCESS} 에 쓸 수 있어요. ${INBOX_REPO} 하나만 고른 토큰을 만들어 주세요.`);
    const c = await fetch(`https://api.github.com/repos/${owner()}/${INBOX_REPO}/contents/README.md`, {method:"PUT", headers:{...H, "Content-Type":"application/json"}, body: JSON.stringify({message:"permission check", content:"", sha:"0000000000000000000000000000000000000000"})});
    if (c.status === 409 || c.status === 422) throw new Error("권한이 너무 넓어요: Contents 쓰기까지 있어요. 권한은 Issues 하나만 주세요.");
    const t = await inboxApi("/issues", {method:"POST", body: JSON.stringify({title:"연결 확인", body:"허브 신청함 연결 확인 (자동으로 닫혀요)"})}, tok);
    await inboxApi(`/issues/${t.number}`, {method:"PATCH", body: JSON.stringify({state:"closed"})}, tok);
    if (!D.settings.inviteCode){ D.settings.inviteCode = joinGen(); await save([], "invite code"); }
    await saveCfg({on: true, tok: obf(tok), codeHash: await sha(D.settings.inviteCode), repo: INBOX_REPO, at: new Date().toISOString()}, "Hub inbox: key");
    closeSheet(); toast("✓ 신청함을 연결했어요"); loadAcc();
  } catch(e) { out.className = "hint bad"; out.textContent = e.message; $("tkSave").disabled = false; }
}

/* ---------- 신청자: 자동 신청함으로 보내기 (hub.js submitApply 에서 부름) ---------- */
function joinCode(){ try { return localStorage.getItem(JOINKEY) || ""; } catch(e) { return ""; } }
(function grabJoin(){ const m = location.hash.match(/#join=([A-Za-z0-9-]{4,20})/); if (m){ try { localStorage.setItem(JOINKEY, m[1].toUpperCase()); } catch(e) {} history.replaceState(null, "", location.pathname); } })();
function sentToday(){ try { const s = JSON.parse(localStorage.getItem(SENTKEY) || "{}"); return s.d === today() ? s.n : 0; } catch(e) { return 0; } }
function markSent(){ try { localStorage.setItem(SENTKEY, JSON.stringify({d: today(), n: sentToday() + 1})); } catch(e) {} }
// 반환: true = 신청함에 접수됨, false = 신청함을 쓸 수 없어 카톡 링크로
async function sendToInbox(sealed, onTick){
  const cg = await ghGet(ACCESS, "hub/inbox.json", false); const cfg = cg.data;
  if (!cfg || !cfg.on || !cfg.tok) return false;
  const tok = deobf(cfg.tok); if (!tok) return false;
  const n = await powSolve(sealed, onTick);
  const r = await fetch(`https://api.github.com/repos/${owner()}/${INBOX_REPO}/issues`, {method:"POST", headers:{Accept:"application/vnd.github+json", Authorization:"Bearer " + tok, "Content-Type":"application/json"},
    body: JSON.stringify({title: "신청", body: JSON.stringify({v:1, s: sealed, n, d: devId()})})});
  if (!r.ok) return false;
  markSent(); return true;
}

/* ---------- 🏷 닉네임 (AI 코치가 부르는 이름) — english-class-share/nicknames.json {users:{id:닉네임}} (profiles.json 과 분리: 온보딩 판정에 영향 없음) ---------- */
function nickOf(id){ const v = ACC.nick && ACC.nick[String(id).toLowerCase()]; return typeof v === "string" ? v : ""; }
function nickSheet(id){
  const u = ACC.users.find(x => x.id === id) || {id};
  openSheet(`<h2>🏷️ 닉네임 · ${esc(u.name || id)}</h2>
    <p class="hint">로그인 아이디 <b class="mono">@${esc(id)}</b>는 그대로 두고, <b>AI 코치가 부르는 이름</b>만 정해요 (예: Ed, 근호). 비워 두고 저장하면 아이디로 불러요.<br>학생이 AI 코치에서 직접 바꾸거나 대화 중 "Call me ○○" / "○○라고 불러줘"라고 해도 바뀌어요.</p>
    <input id="nkIn" maxlength="20" value="${esc(nickOf(id))}" placeholder="불러 줄 이름" autocomplete="off">
    <div class="btns"><button class="ghost" data-act="close">취소</button><button data-act="accNickGo" data-id="${esc(id)}" style="flex:1">저장</button></div><div class="hint" id="nkMsg"></div>`);
  setTimeout(() => { const i = document.getElementById("nkIn"); if (i){ i.focus(); i.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); accNickGo(id); } }); } }, 30);
}
async function accNickGo(id){
  const v = String((document.getElementById("nkIn") || {}).value || "").replace(/["“”'‘’<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 20), msg = document.getElementById("nkMsg"), key = String(id).toLowerCase();
  if (msg) msg.textContent = "저장 중…";
  try {
    const g = await ghGet(SHARE, "nicknames.json"); const o = g.data && g.data.users ? g.data : {users:{}};
    if (v) o.users[key] = v; else delete o.users[key];
    await ghPut(SHARE, "nicknames.json", o, `Nickname: ${key} by master`, g.sha);
    ACC.nick = o.users; closeSheet(); renderAcc(); toast(v ? `🏷️ ${id} → "${v}"(으)로 부르게 했어요` : `🏷️ ${id} 닉네임을 지웠어요`);
  } catch(e) { if (msg){ msg.textContent = "저장 실패: " + e.message; msg.classList.add("bad"); } }
}

/* ---------- 버튼 연결 ---------- */
Object.assign(ACT, {
  accNick: d => nickSheet(d.id), accNickGo: d => accNickGo(d.id),
  accRen: d => { const u = ACC.users.find(x => x.id === d.id); renameSheet("cal", d.id, u && u.name); },
  hubRen: d => { const p = person(d.id); renameSheet("hub", d.id, p && p.name); },
  accRenGo: d => accRenGo(d.kind, d.id),
  accNew: () => accNew(), accMake: () => accMake(), accReinv: d => accReinv(d.id), accDel: (d, b) => accDel(d.id, b),
  accSeg: d => { ACC.seg = d.k; renderAcc(); }, accReload: () => { ACC.loaded = false; renderAcc(); loadAcc(); },
  accOpen: d => accOpen(d.k), accRej: (d, b) => accRej(d.k, b), accRejSus: () => accRejSus(),
  accUnlock: () => accUnlock(), accUnlockGo: () => accUnlockGo(), accLock: () => { ACC.unlocked = false; clearTimeout(ACC.lockT); renderAcc(); },
  accSw: () => accSw(), accCode: () => accCode(), accCodeUndo: () => accCodeUndo(), accTok: () => accTok(), accTokSave: () => accTokSave(),
  cfYes: () => { closeSheet(); const f = confirmSheet.ok; confirmSheet.ok = null; cfCancel = null; f && f(); },
  cfNo: () => { closeSheet(); const f = cfCancel; cfCancel = null; f && f(); },
});
document.addEventListener("change", e => { if (e.target.dataset.change === "accRole") accRole(e.target.dataset.id, e.target.value, e.target); });
document.addEventListener("keydown", e => { if (e.target && e.target.id === "ulPw" && e.key === "Enter") accUnlockGo(); });
