"use strict";
/* =====================================================================
   처음 로그인한 학생 · 시작하기 / 배정 대기 / 선생님 인터뷰  (app.js 다음에 불러옴)
   - 이 수업(Daniel 수업)을 보는 사람: 마스터 · 선생님 · 설정 "이 수업 학생 아이디"(members)에 있는 학생
   - 그 밖의 학생: 처음엔 시작하기(6단계) → 저장하면 배정 대기 화면 (AI 코치 · 레벨 테스트 · 인터뷰)
   저장 위치 (english-class-share)
     profiles.json   {users:{아이디:{goal,level,ints,slots,len,per,budget,tel,ai,savedAt}}}   slots = ["요일(0=월)-HH:MM"] · KST
     interviews.json {slots:[{id,at:"YYYY-MM-DD HH:MM"(KST),by}], books:[{id,slot,student,name,status:wait|ok,at,dec}]}
     coach-interests.json  ← AI 코치 관심사·OPIc 설정을 함께 맞춤
   모든 시간은 KST 로 저장하고, 보는 사람 기기가 다른 나라면 옆에 그 나라 시간을 같이 보여 줌
   ===================================================================== */
const OB = {loaded:false, prof:{}, pSha:null, iv:{slots:[], books:[]}, iSha:null, mode:"", step:0, d:null, paint:null};
const tr2 = (ko, en) => lang === "en" ? en : ko;
const OB_GOALS = [["opic","🎓 OPIc 시험 준비","🎓 OPIc exam prep","시험 형식 질문·피드백","Exam-style questions"],["biz","💼 비즈니스 회화","💼 Business English","회의·이메일·발표","Meetings, email, presenting"],["daily","☕ 일상 회화","☕ Everyday English","편하게 말하기","Talk comfortably"],["travel","✈ 여행 영어","✈ Travel English","공항·호텔·식당","Airport, hotel, restaurant"],["kids","🧒 자녀 영어","🧒 English for my child","아이를 위한 수업","Classes for a child"]];
const OB_INTS = [["work","반도체·기술 업무","Chips & tech work"],["biz","비즈니스 미팅·이메일","Business meetings & email"],["travel","여행","Travel"],["movies","영화·드라마","Movies & dramas"],["music","음악","Music"],["sports","운동·자전거·걷기","Exercise, cycling & walking"],["food","요리·맛집·카페","Food & cafés"],["money","투자·경제","Investing & economy"],["home","집·부동산·동네","Home & neighbourhood"],["family","가족·육아·교육","Family & education"],["books","책·자기계발","Books & self-growth"],["ai","IT·AI·스마트폰","IT, AI & phones"],["culture","문화·역사·공연","Culture & shows"],["health","건강·생활습관","Health & habits"]];
const OB_DAYS = [["월","Mon"],["화","Tue"],["수","Wed"],["목","Thu"],["금","Fri"],["토","Sat"],["일","Sun"]], OB_H0 = 7, OB_ROWS = (24 - OB_H0) * 2;
const obHM = r => { const m = OB_H0 * 60 + r * 30; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const obRow = hm => { const [h, m] = hm.split(":").map(Number); return (h * 60 + m - OB_H0 * 60) / 30; };

/* ---------- 시간대 ---------- */
const myTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Seoul"; } catch(e) { return "Asia/Seoul"; } };
const abroad = () => myTz() !== "Asia/Seoul" && localOffsetMin(Date.now()) !== 540;
function localOffsetMin(ms){ ms = Math.floor(ms / 60000) * 60000; const p = {}; new Intl.DateTimeFormat("en-US", {timeZone: myTz(), year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).formatToParts(new Date(ms)).forEach(x => p[x.type] = x.value);
  return Math.round((Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - ms) / 60000); }
const kstMs = s => { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], m[4] - 9, +m[5]) : NaN; };
const tzCity = () => { const z = myTz(); return (z.split("/").pop() || z).replace(/_/g, " "); };
function localTxt(ms){ const p = {}; new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "ko-KR", {timeZone: myTz(), month:"numeric", day:"numeric", weekday:"short", hour:"2-digit", minute:"2-digit", hourCycle:"h23"}).formatToParts(new Date(ms)).forEach(x => p[x.type] = x.value);
  return `${p.month}/${p.day}(${p.weekday}) ${p.hour}:${p.minute}`; }
function kstTxt(ms){ const p = kstParts(new Date(ms)), w = OB_DAYS[(new Date(ms + 9 * 3600e3).getUTCDay() + 6) % 7]; return `${+p.month}/${+p.day}(${tr2(w[0], w[1])}) ${p.hour}:${p.minute}`; }
// "11/29(일) 18:00 KST  [타슈켄트 14:00]"  — 다른 나라에서 보면 옆에 현지 시간
function dualTxt(ms){ return `${kstTxt(ms)} KST` + (abroad() ? `<span class="loctime">${esc(tzCity())} ${esc(localTxt(ms))}</span>` : ""); }
// 달력·Zoom 카드에서 쓰는 짧은 표시: " (내 시간 13:00)"
window.localSuffix = ms => abroad() ? ` (${tr2("내 시간", "your time")} ${localTxt(ms).split(" ")[1]})` : "";
function tzBanner(){ if (!abroad()) return ""; const off = localOffsetMin(Date.now()) - 540, h = off / 60;
  return `<div class="tzbar">🌏 ${tr2(`모든 수업 시간은 <b>KST(한국 시간)</b> 기준이에요. 옆에 <b>${esc(tzCity())}</b> 시간이 같이 보여요 (KST ${h >= 0 ? "+" : "−"}${Math.abs(h)}시간).`, `All class times are in <b>KST (Korea time)</b>. Your <b>${esc(tzCity())}</b> time is shown next to them (KST ${h >= 0 ? "+" : "−"}${Math.abs(h)}h).`)}</div>`; }

/* ---------- 누가 이 수업을 보나 ---------- */
const classMembers = () => String(($("members") && $("members").value) || "edward1004").split(/[\s,]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
// 인터뷰 담당: 설정 "인터뷰 담당 아이디"(ivHost, 기본 edward1004) 에 있는 사람만 인터뷰 시간을 열고 확정함
const ivHosts = () => String(($("ivHost") && $("ivHost").value) || "edward1004").split(/[\s,]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
const isIvTeacher = () => isSub() && ivHosts().includes(String(auth.login || "").toLowerCase());
const isClassMember = () => isMaster() || isTeacher() || (isSub() && classMembers().includes(String(auth.login || "").toLowerCase()));

/* ---------- 공유 파일 읽고 쓰기 ---------- */
async function mutateShare(path, fn, msg){
  for (let i = 0; i < 2; i++){
    const g = await ghGet(SHARE_REPO, path); const data = fn(g.data || null);
    try { const sha = await ghPut(SHARE_REPO, path, data, msg, g.sha, null, true); return {data, sha}; } catch(e) { if (i) throw e; }
  }
}
async function obLoad(){
  try { const [pg, ig] = await Promise.all([ghGet(SHARE_REPO, "profiles.json"), ghGet(SHARE_REPO, "interviews.json")]);
    OB.prof = (pg.data && pg.data.users) || {}; OB.iv = Object.assign({slots:[], books:[]}, ig.data || {}); } catch(e) {}
  OB.loaded = true;
}
const me = () => String((auth && auth.login) || "").toLowerCase();
const myProfile = () => OB.prof[me()] || null;
const myBook = () => OB.iv.books.find(b => b.student === me() && b.status !== "cancel") || null;
const slotById = id => OB.iv.slots.find(s => s.id === id);
const freeSlots = () => { const now = Date.now(), taken = new Set(OB.iv.books.filter(b => b.status !== "cancel" && b.student !== me()).map(b => b.slot));
  return OB.iv.slots.filter(s => kstMs(s.at) > now + 30 * 60e3 && !taken.has(s.id)).sort((a, b) => a.at.localeCompare(b.at)); };

/* ---------- 화면 고르기 (app.js render 끝에서 부름) ---------- */
let obBusy = false;
window.onbCheck = async function(){
  const want = isEditor() && isStudent() && !isClassMember();
  document.body.classList.toggle("onb", want);
  if (isIvTeacher() && !obBusy && !OB.loaded){ obBusy = true; await obLoad(); obBusy = false; OB.tl = lang; renderIvTeacher(); }
  else if (isIvTeacher() && OB.loaded && OB.tl !== lang){ OB.tl = lang; renderIvTeacher(); }
  if (!want){ OB.mode = ""; return; }
  if (!OB.loaded){ if (obBusy) return; obBusy = true; await obLoad(); obBusy = false; }
  const mode = myProfile() && OB.mode !== "wizard" ? "wait" : "wizard";
  if (mode !== OB.mode || OB.lang !== lang){ OB.lang = lang; OB.mode = mode; if (mode === "wizard" && !OB.d){ OB.step = 0; OB.d = draftFrom(myProfile()); } renderOnb(); }
};
function draftFrom(p){ p = p || {}; return {goal: p.goal || "", level: p.level || "IM2", ints: [...(p.ints || [])], slots: new Set(p.slots || []), len: p.len || "25", per: p.per || "1", budget: p.budget || "", tel: p.tel || "", ai: p.ai ? {...p.ai} : {mode:"now"}, ivPick: (myBook() || {}).slot || ""}; }

/* ---------- 시작하기 (6단계) ---------- */
function slotSum(set){ if (!set.size) return tr2("아직 고른 시간이 없어요", "No times chosen yet");
  const out = []; for (let d = 0; d < 7; d++){ let r = 0; while (r < OB_ROWS){ if (set.has(d + "-" + obHM(r))){ let e = r; while (e + 1 < OB_ROWS && set.has(d + "-" + obHM(e + 1))) e++; out.push(`${tr2(OB_DAYS[d][0], OB_DAYS[d][1])} ${obHM(r)}–${obHM(e + 1)}`); r = e + 1; } else r++; } }
  return "✓ " + out.join(" · ") + " (KST)"; }
const fitsMe = s => { const ms = kstMs(s.at), dt = new Date(ms + 9 * 3600e3), d = (dt.getUTCDay() + 6) % 7; return OB.d && OB.d.slots.has(d + "-" + s.at.slice(11)); };
const OB_STEPS = [
  {ok: d => !!d.goal, q: () => tr2("무엇을 하고 싶으세요?", "What would you like to do?"), sub: () => tr2("하나를 골라 주세요. 선생님 매칭과 AI 코치 연습 방식에 쓰여요.", "Pick one. It's used for matching and for AI coach practice."),
   body: d => `<div class="obbig">${OB_GOALS.map(g => `<button type="button" data-obgoal="${g[0]}" class="${d.goal === g[0] ? "on" : ""}"><b>${tr2(g[1], g[2])}</b><span>${tr2(g[3], g[4])}</span></button>`).join("")}</div>
     ${d.goal === "opic" ? `<label>${tr2("OPIc 목표 등급", "OPIc target level")}</label><select id="obLv">${["IM1","IM2","IM3","IH","AL"].map(l => `<option ${l === d.level ? "selected" : ""}>${l}</option>`).join("")}</select>` : ""}`},
  {ok: d => d.ints.length > 0, q: () => tr2("관심사를 골라 주세요", "Choose your interests"), sub: () => tr2("여러 개 골라도 돼요. AI 선생님과 실제 선생님이 이 주제로 대화해요.", "Pick as many as you like. Your teachers will talk about these."),
   body: d => `<div class="obchips">${OB_INTS.map(x => `<button type="button" class="obchip ${d.ints.includes(x[0]) ? "on" : ""}" data-obint="${x[0]}">${tr2(x[1], x[2])}</button>`).join("")}</div>`},
  {ok: d => d.slots.size > 0, q: () => tr2("수업 가능한 시간을 골라 주세요", "When can you take classes?"), sub: () => tr2("30분 단위 · <b>KST(한국 시간)</b> 기준 · 칸을 누르거나 쭉 끌면 여러 칸이 한 번에 칠해져요.", "30-minute slots · <b>KST (Korea time)</b> · tap or drag across cells."),
   body: d => `<div class="obquick"><button type="button" data-obq="wkEve">${tr2("평일 저녁 19–22시", "Weekday evenings 19–22")}</button><button type="button" data-obq="wkMor">${tr2("주말 오전 9–12시", "Weekend mornings 9–12")}</button><button type="button" data-obq="clear">${tr2("모두 지우기", "Clear")}</button></div>
     <div class="obgw" id="obGw"><div class="obgrid" id="obGrid"><div class="hh"></div>${OB_DAYS.map((w, i) => `<div class="hh ${i === 6 ? "sun" : ""}">${tr2(w[0], w[1])}</div>`).join("")}
     ${Array.from({length: OB_ROWS}, (_, r) => `<div class="tm ${r % 2 ? "" : "hr"}">${r % 2 ? "" : obHM(r)}</div>${OB_DAYS.map((_, dd) => `<button type="button" class="c ${r % 2 ? "half" : ""} ${d.slots.has(dd + "-" + obHM(r)) ? "on" : ""}" data-obc="${dd}-${obHM(r)}" aria-label="${OB_DAYS[dd][1]} ${obHM(r)}"></button>`).join("")}`).join("")}</div></div>
     <p class="hint" id="obSlotSum">${esc(slotSum(d.slots))}</p>`},
  {ok: d => !!String(d.tel).trim(), q: () => tr2("수업 방식과 연락처", "Class style and contact"), sub: () => tr2("선생님 매칭과 수업료 안내에 쓰여요. 마스터와 배정된 선생님만 볼 수 있어요.", "Used for matching and fees. Only the master and your teacher can see it."),
   body: d => `<div class="row2"><div><label>${tr2("1회 수업 길이", "Class length")}</label><select id="obLen"><option value="25" ${d.len === "25" ? "selected" : ""}>25${tr2("분", " min")}</option><option value="50" ${d.len === "50" ? "selected" : ""}>50${tr2("분", " min")}</option></select></div>
     <div><label>${tr2("일주일에", "Per week")}</label><select id="obPer">${["1","2","3"].map(n => `<option value="${n}" ${d.per === n ? "selected" : ""}>${n}${tr2("회", "×")}</option>`).join("")}</select></div></div>
     <div class="row2"><div><label>${tr2("1회 예산 (USD, 선택)", "Budget per class (USD, optional)")}</label><input id="obBud" type="number" min="0" value="${esc(d.budget)}"></div><div><label>${tr2("연락처 (카톡 아이디 또는 전화)", "Contact (KakaoTalk ID or phone)")}</label><input id="obTel" value="${esc(d.tel)}"></div></div>`},
  {ok: () => true, q: () => tr2("레벨 확인 · 선생님 인터뷰", "Level check · teacher interview"), sub: () => tr2("둘 다 하면 나에게 맞는 수업을 더 빨리 정할 수 있어요. 나중에 해도 돼요.", "Doing both helps us find the right class faster. You can also do them later."),
   body: d => { const fs = freeSlots();
     return `<div class="obopt ${d.ai.mode !== "skip" ? "on" : ""}"><h3>🤖 ${tr2("AI 영어 코치와 레벨 테스트", "Level test with the AI coach")} <span class="hint">${tr2("· 약 10분 · 무료", "· about 10 min · free")}</span></h3>
       <p class="hint">${tr2("AI 선생님이 말하기 질문 5개를 하고 예상 레벨을 알려 줘요. 결과는 선생님 매칭에 쓰여요.", "The AI teacher asks 5 speaking questions and estimates your level. It's used for matching.")}</p>
       <div class="obpick">${[["now", tr2("저장하고 바로 하기", "Right after saving")], ["later", tr2("시간 정해 두기", "Set a time")], ["skip", tr2("나중에", "Later")]].map(([k, n]) => `<button type="button" data-obai="${k}" class="${d.ai.mode === k ? "on" : ""}">${n}</button>`).join("")}</div>
       ${d.ai.mode === "later" ? `<label>${tr2("언제 할까요? (KST)", "When? (KST)")}</label><input id="obAiWhen" type="datetime-local" value="${esc(d.ai.when || "")}">` : ""}</div>
     <div class="obopt ${d.ivPick ? "on" : ""}"><h3>🎥 ${tr2("인터뷰 잡기", "Book an interview")} <span class="hint">${tr2("· 15분 · Zoom · 무료", "· 15 min · Zoom · free")}</span></h3>
       <p class="hint">${tr2("수업 방식·레벨을 함께 정하는 짧은 인터뷰예요. 열어 둔 시간 중에서 골라요 (KST). <b>✓</b> = 내 수업 가능 시간과 겹쳐요.", "A short interview to agree on level and class style. Pick an open time (KST). <b>✓</b> = matches your available times.")}</p>
       <div class="obpick">${fs.length ? fs.map(s => `<button type="button" data-obiv="${esc(s.id)}" class="${d.ivPick === s.id ? "on" : ""} ${fitsMe(s) ? "match" : ""}">${dualTxt(kstMs(s.at))}</button>`).join("") : `<span class="hint">${tr2("아직 선생님이 열어 둔 인터뷰 시간이 없어요. 저장한 뒤 대기 화면에서 다시 볼 수 있어요.", "No interview times are open yet. You can check again after saving.")}</span>`}
       ${fs.length ? `<button type="button" data-obiv="" class="${!d.ivPick ? "on" : ""}" style="border-style:dashed">${tr2("나중에", "Later")}</button>` : ""}</div></div>`; }},
  {ok: () => true, q: () => tr2("이대로 저장할까요?", "Save this?"), sub: () => tr2("저장하면 마스터에게 매칭 요청이 가고, 인터뷰도 함께 신청돼요.", "Saving sends a matching request to the master and books the interview."),
   body: d => `<div class="obsum">${sumRows(d).map(([k, v]) => `<div><b>${k}</b><span>${esc(v)}</span></div>`).join("")}</div>`}];
function sumRows(d){ const g = OB_GOALS.find(x => x[0] === d.goal) || OB_GOALS[2], s = slotById(d.ivPick);
  return [[tr2("하고 싶은 것", "Goal"), tr2(g[1], g[2]).slice(2) + (d.goal === "opic" ? tr2(" · 목표 ", " · target ") + d.level : "")],
    [tr2("관심사", "Interests"), d.ints.map(k => { const x = OB_INTS.find(y => y[0] === k); return x ? tr2(x[1], x[2]) : k; }).join(", ")],
    [tr2("가능한 시간", "Available"), slotSum(d.slots).replace("✓ ", "")],
    [tr2("수업 방식", "Class style"), `${d.len}${tr2("분", " min")} · ${tr2("주", "")} ${d.per}${tr2("회", "×/week")}${d.budget ? ` · $${d.budget}/${tr2("회", "class")}` : ""}`],
    [tr2("연락처", "Contact"), d.tel],
    [tr2("AI 레벨 테스트", "AI level test"), d.ai.mode === "now" ? tr2("저장하고 바로", "Right after saving") : d.ai.mode === "later" ? String(d.ai.when || "").replace("T", " ") + " KST" : tr2("나중에", "Later")],
    [tr2("선생님 인터뷰", "Interview"), s ? kstTxt(kstMs(s.at)) + " KST · 15" + tr2("분", " min") : tr2("나중에", "Later")]]; }
function renderOnb(){
  const box = $("onbView"); if (!box) return;
  if (OB.mode === "wait") return renderWait();
  const d = OB.d, S = OB_STEPS[OB.step];
  box.innerHTML = `${tzBanner()}<div class="card obwiz"><div class="obsteps">${OB_STEPS.map((_, i) => `<i class="${i <= OB.step ? "on" : ""}"></i>`).join("")}</div>
    <div class="hint">${OB.step + 1} / ${OB_STEPS.length}</div><div class="obq">${S.q()}</div><p class="hint obsub">${S.sub()}</p>${S.body(d)}
    <div class="obnav"><button type="button" class="ghost" id="obBack" style="visibility:${OB.step ? "visible" : "hidden"}">← ${tr2("이전", "Back")}</button><span style="flex:1"></span><span class="hint" id="obNeed"></span>
      <button type="button" id="obNext">${OB.step === OB_STEPS.length - 1 ? tr2("✓ 저장하고 시작하기", "✓ Save and start") : tr2("다음 →", "Next →")}</button></div>
    <div class="hint bad" id="obMsg"></div></div>
    <p class="hint" style="text-align:center">${tr2("처음 오셨네요! 고른 내용은 나중에 언제든 바꿀 수 있어요.", "Welcome! You can change all of this later.")}</p>`;
  obBind(); obCheckNext();
  const gw = $("obGw"); if (gw) gw.scrollTop = (9 - OB_H0) * 2 * 22;
}
function obCheckNext(){ const ok = OB_STEPS[OB.step].ok(OB.d); $("obNext").disabled = !ok; $("obNeed").textContent = ok ? "" : tr2("하나 이상 골라 주세요", "Please choose at least one"); }
function obBind(){
  const d = OB.d, box = $("onbView");
  box.querySelectorAll("[data-obgoal]").forEach(b => b.onclick = () => { d.goal = b.dataset.obgoal; renderOnb(); });
  box.querySelectorAll("[data-obint]").forEach(b => b.onclick = () => { const i = d.ints.indexOf(b.dataset.obint); i < 0 ? d.ints.push(b.dataset.obint) : d.ints.splice(i, 1); b.classList.toggle("on"); obCheckNext(); });
  box.querySelectorAll("[data-obai]").forEach(b => b.onclick = () => { d.ai.mode = b.dataset.obai; renderOnb(); });
  box.querySelectorAll("[data-obiv]").forEach(b => b.onclick = () => { d.ivPick = b.dataset.obiv; renderOnb(); });
  box.querySelectorAll("[data-obq]").forEach(b => b.onclick = () => { const q = b.dataset.obq;
    if (q === "clear") d.slots.clear();
    if (q === "wkEve") for (let w = 0; w < 5; w++) for (let r = obRow("19:00"); r < obRow("22:00"); r++) d.slots.add(w + "-" + obHM(r));
    if (q === "wkMor") for (let w = 5; w < 7; w++) for (let r = obRow("09:00"); r < obRow("12:00"); r++) d.slots.add(w + "-" + obHM(r));
    renderOnb(); });
  const g = $("obGrid");
  if (g){ const upd = () => { $("obSlotSum").textContent = slotSum(d.slots); obCheckNext(); };
    const set = (c, on) => { on ? d.slots.add(c.dataset.obc) : d.slots.delete(c.dataset.obc); c.classList.toggle("on", on); };
    g.addEventListener("pointerdown", e => { const c = e.target.closest(".c"); if (!c) return; e.preventDefault(); OB.paint = !c.classList.contains("on"); set(c, OB.paint); upd(); });
    g.addEventListener("pointermove", e => { if (OB.paint === null) return; const el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest && el.closest(".c"); if (c && g.contains(c) && c.classList.contains("on") !== OB.paint){ set(c, OB.paint); upd(); } });
    window.addEventListener("pointerup", () => { OB.paint = null; }, {once: true}); }
  [["obLv","level"],["obLen","len"],["obPer","per"],["obBud","budget"],["obTel","tel"]].forEach(([id, k]) => { const e = $(id); if (e) e.oninput = e.onchange = () => { d[k] = e.value; obCheckNext(); }; });
  const aw = $("obAiWhen"); if (aw) aw.onchange = () => { d.ai.when = aw.value; };
  $("obBack").onclick = () => { if (OB.step){ OB.step--; renderOnb(); } };
  $("obNext").onclick = () => { if (OB.step < OB_STEPS.length - 1){ OB.step++; renderOnb(); window.scrollTo(0, 0); } else obSave(); };
}
const OPIC_DEF = ["home","park","cafe","music","movies","walk","trip_kr"];
async function obSave(){
  const d = OB.d, out = $("obMsg"), id = me(); $("obNext").disabled = true; out.className = "hint"; out.textContent = tr2("저장 중…", "Saving…");
  const rec = {goal: d.goal, level: d.level, ints: d.ints, slots: [...d.slots].sort(), len: d.len, per: d.per, budget: d.budget, tel: String(d.tel).trim().slice(0, 80), name: auth.name || id,
    ai: {mode: d.ai.mode, when: d.ai.mode === "later" ? d.ai.when || "" : "", done: (myProfile() && myProfile().ai && myProfile().ai.done) || null}, savedAt: nowStamp()};
  try {
    const r = await mutateShare("profiles.json", x => { const o = x && x.users ? x : {users:{}}; o.users[id] = rec; return o; }, `Profile: ${id}`); OB.prof = r.data.users;
    const old = myBook();
    if (d.ivPick !== ((old || {}).slot || "")){
      const r2 = await mutateShare("interviews.json", x => { const o = Object.assign({slots:[], books:[]}, x || {});
        o.books = o.books.filter(b => !(b.student === id && b.status !== "cancel"));
        if (d.ivPick){ if (o.books.some(b => b.slot === d.ivPick && b.status !== "cancel")) throw new Error(tr2("방금 다른 학생이 그 인터뷰 시간을 잡았어요. 다른 시간을 골라 주세요.", "Someone just took that interview time. Please pick another."));
          o.books.push({id: "V" + Date.now().toString(36), slot: d.ivPick, student: id, name: auth.name || id, status: "wait", at: nowStamp()}); }
        return o; }, `Interview: ${id}`); OB.iv = r2.data;
    }
    try { await mutateShare("coach-interests.json", x => { const o = x && x.users ? x : {users:{}}; const p = o.users[id] || {};
      o.users[id] = {...p, track: d.goal === "opic" ? "opic" : "general", level: d.level, interests: d.ints.filter(k => OB_INTS.some(y => y[0] === k)), opic: p.opic && p.opic.length ? p.opic : OPIC_DEF, updatedAt: new Date().toISOString(), by: id}; return o; }, `Coach interests: ${id}`); } catch(e) {}
    try { logActivity("profile", d.goal); } catch(e) {}
    OB.mode = "wait"; renderOnb(); window.scrollTo(0, 0);
    if (d.ai.mode === "now") location.href = "voice-coach/?level=1";
  } catch(e) { out.className = "hint bad"; out.textContent = e.message; $("obNext").disabled = false; }
}

/* ---------- 배정 대기 ---------- */
function renderWait(){
  const box = $("onbView"), p = myProfile() || {}, bk = myBook(), s = bk && slotById(bk.slot), lv = p.ai && p.ai.done;
  const d = draftFrom(p);
  const steps = [[tr2("내 정보 저장", "Profile saved"), "ok"], [tr2("AI 레벨 테스트", "AI level test"), lv ? "ok" : "now"], [tr2("선생님 인터뷰", "Teacher interview"), bk && bk.status === "ok" && s && kstMs(s.at) < Date.now() ? "ok" : lv ? "now" : ""], [tr2("매칭·수업 확정", "Match & schedule"), ""], [tr2("첫 수업", "First class"), ""]];
  const ivLive = bk && bk.status === "ok" && s && Date.now() > kstMs(s.at) - 5 * 60e3 && Date.now() < kstMs(s.at) + 20 * 60e3 && zoomUrl();
  box.innerHTML = `${tzBanner()}<div class="card obwait"><div class="ic">⏳</div><h2>${tr2("수업 배정을 기다리고 있어요", "We're finding your class")}</h2>
    <p class="hint">${tr2("고른 시간에 맞는 선생님을 찾고 있어요. 수업이 정해지면 이 자리에 <b>나만의 수업 달력</b>이 생겨요.", "We're matching you with a teacher for your times. Once set, <b>your own class calendar</b> appears here.")}</p>
    <div class="obtl">${steps.map(([n, c], i) => `<div class="${c}"><b>${c === "ok" ? "✓" : i + 1}</b>${n}</div>`).join("")}</div></div>
    <div class="card"><h2>📅 ${tr2("레벨 확인 · 인터뷰", "Level check · interview")}</h2>
      <div class="item"><div class="hd2"><b>🤖 ${tr2("AI 레벨 테스트", "AI level test")}</b>${lv ? `<span class="obst ai">${tr2("결과", "Result")} ${esc(lv.lv)}</span>` : `<span class="obst wait">${p.ai && p.ai.mode === "later" && p.ai.when ? tr2("예약 ", "Planned ") + esc(String(p.ai.when).replace("T", " ")) + " KST" : tr2("아직 안 함", "Not yet")}</span>`}</div>
        <div class="hint">${lv ? `${esc(lv.at)} · ${tr2("AI 예상치예요 · 인터뷰에서 선생님이 다시 확인해요", "AI estimate · the teacher confirms it in the interview")}` : tr2("약 10분 · 말하기 질문 5개", "About 10 min · 5 speaking questions")}</div>
        <div class="btns"><a class="btnlink sm" href="voice-coach/?level=1">${lv ? tr2("다시 해 보기", "Try again") : tr2("지금 시작", "Start now")}</a></div></div>
      <div class="item"><div class="hd2"><b>🎥 ${tr2("선생님 인터뷰", "Teacher interview")}</b>${bk && s ? (bk.status === "ok" ? `<span class="obst ok">${tr2("확정", "Confirmed")}</span>` : `<span class="obst wait">${tr2("선생님 확인 대기", "Waiting for the teacher")}</span>`) : `<span class="obst wait">${tr2("아직 안 잡음", "Not booked")}</span>`}</div>
        ${bk && s ? `<div>🕒 ${dualTxt(kstMs(s.at))} · 15${tr2("분", " min")}</div>` : ""}
        <div class="hint">${bk && bk.status === "ok" ? tr2("인터뷰 5분 전부터 아래 단추로 Zoom에 들어가요.", "Join Zoom with the button below from 5 minutes before.") : bk ? tr2("선생님이 확정하면 이 자리에 표시돼요.", "It shows here once the teacher confirms.") : tr2("선생님이 열어 둔 시간 중에서 골라요.", "Pick one of the teacher's open times.")}</div>
        <div class="btns">${ivLive ? `<a class="btnlink sm" href="${esc(zoomUrl())}" target="_blank" rel="noopener">🎥 ${tr2("인터뷰 입장", "Join interview")}</a>` : ""}<button class="ghost sm" id="obIvEdit">${bk ? tr2("시간 바꾸기", "Change time") : tr2("인터뷰 잡기", "Book interview")}</button>${bk ? `<button class="ghost sm danger" id="obIvX">${tr2("취소", "Cancel")}</button>` : ""}</div></div></div>
    <div class="obgrid2"><div class="obcoach"><h2>🎙 ${tr2("그동안 AI 코치로 연습하세요", "Practise with the AI coach meanwhile")}</h2>
        <p>${esc(tr2((p.goal === "opic" ? `OPIc ${p.level} 목표로 시험 형식 질문을 연습해요. ` : "") + "고른 관심사 중에서 AI 선생님이 주제를 골라 줘요.", (p.goal === "opic" ? `Practise OPIc-style questions (target ${p.level}). ` : "") + "The AI teacher picks topics from your interests."))}</p>
        <a class="btnlink" href="voice-coach/">${tr2("AI 음성 코치 열기", "Open the AI voice coach")}</a></div>
      <div class="card" style="margin:0"><h2>📋 ${tr2("내 정보", "My info")}</h2><div class="obkv">${sumRows(d).slice(0, 5).map(([k, v]) => `<div><span>${k}</span> · ${esc(v)}</div>`).join("")}</div>
        <div class="btns"><button class="ghost sm" id="obEdit">✏ ${tr2("바꾸기", "Edit")}</button></div></div></div>`;
  $("obEdit").onclick = () => { OB.mode = "wizard"; OB.step = 0; OB.d = draftFrom(myProfile()); renderOnb(); };
  $("obIvEdit").onclick = () => { OB.mode = "wizard"; OB.step = 4; OB.d = draftFrom(myProfile()); renderOnb(); };
  if ($("obIvX")) $("obIvX").onclick = async () => { try { const r = await mutateShare("interviews.json", x => { const o = Object.assign({slots:[], books:[]}, x || {}); o.books = o.books.filter(b => !(b.student === me() && b.status !== "cancel")); return o; }, `Interview cancel: ${me()}`); OB.iv = r.data; renderWait(); } catch(e) { setSync(e.message, true); } };
}

/* ---------- 선생님: 인터뷰 시간 열기 · 확정 ---------- */
function renderIvTeacher(){
  const box = $("ivCard"); if (!box) return;
  if (!isIvTeacher()){ box.style.display = "none"; return; }
  box.style.display = "";
  const now = Date.now(), slots = OB.iv.slots.filter(s => kstMs(s.at) > now - 60 * 60e3).sort((a, b) => a.at.localeCompare(b.at));
  const books = OB.iv.books.filter(b => b.status !== "cancel" && slotById(b.slot) && kstMs(slotById(b.slot).at) > now - 60 * 60e3);
  const prof = id => OB.prof[id] || {};
  box.innerHTML = `${tzBanner()}<h2>🎥 ${tr2("학생 인터뷰", "Student interviews")} ${books.filter(b => b.status === "wait").length ? `<span class="logcount">(${books.filter(b => b.status === "wait").length})</span>` : ""}</h2>
    ${books.length ? books.map(b => { const s = slotById(b.slot), p = prof(b.student), g = OB_GOALS.find(x => x[0] === p.goal);
      return `<div class="pendrow"><div><b>${esc(b.name || b.student)}</b> <span class="hint">@${esc(b.student)}</span> ${b.status === "ok" ? `<span class="obst ok">${tr2("확정", "Confirmed")}</span>` : `<span class="obst wait">${tr2("확인 대기", "Needs your OK")}</span>`}</div>
        <div>🕒 ${dualTxt(kstMs(s.at))} · 15${tr2("분", " min")}</div>
        <div class="hint">${esc([g ? tr2(g[1], g[2]) + (p.goal === "opic" ? " " + p.level : "") : "", p.ai && p.ai.done ? "AI " + p.ai.done.lv : "", (p.ints || []).map(k => { const x = OB_INTS.find(y => y[0] === k); return x ? tr2(x[1], x[2]) : k; }).join(", ")].filter(Boolean).join(" · "))}</div>
        ${b.status === "ok" ? "" : `<div class="btns"><button class="sm" data-ivok="${esc(b.id)}">✓ ${tr2("확정", "Confirm")}</button><button class="ghost sm" data-ivno="${esc(b.id)}">${tr2("이 시간은 안 돼요", "Can't make it")}</button></div>`}</div>`; }).join("")
      : `<div class="hint">${tr2("들어온 인터뷰 요청이 없어요.", "No interview requests yet.")}</div>`}
    <div class="ivtabs"><button type="button" data-ivtab="iv" class="${OB.ivTab !== "wk" ? "on" : ""}">🎥 ${tr2("인터뷰 시간 열기", "Open interview times")}</button><button type="button" data-ivtab="wk" class="${OB.ivTab === "wk" ? "on" : ""}">🗓 ${tr2("수업 가능 시간 (매주)", "Weekly class availability")}</button></div>
    <div id="ivGridBox"></div>
    <div class="hint" id="ivMsg"></div>`;
  box.querySelectorAll("[data-ivtab]").forEach(b => b.onclick = () => { OB.ivTab = b.dataset.ivtab; renderIvTeacher(); });
  renderHostGrid();
  const decide = async (id, ok) => { try { const r = await mutateShare("interviews.json", x => { const o = Object.assign({slots:[], books:[]}, x || {}); const b = o.books.find(y => y.id === id); if (b){ b.status = ok ? "ok" : "cancel"; b.dec = nowStamp(); b.by = me(); } return o; }, `Interview ${ok ? "confirm" : "decline"} by ${me()}`); OB.iv = r.data; renderIvTeacher();
      const b = OB.iv.books.find(y => y.id === id), s = b && slotById(b.slot);
      if (b && s && typeof announceB === "function") announceB(ok ? "approved" : "info", () => ok ? tr2(`${b.name || b.student}님 선생님 인터뷰 확정: ${kstTxt(kstMs(s.at))} KST (15분, Zoom)`, `Interview confirmed for ${b.name || b.student}: ${kstTxt(kstMs(s.at))} KST (15 min, Zoom)`) : tr2(`${b.name || b.student}님 인터뷰 시간이 안 돼요. 다른 시간을 골라 주세요.`, `${b.name || b.student}: the teacher can't make that interview time. Please pick another.`));
    } catch(e) { $("ivMsg").textContent = e.message; } };
  box.querySelectorAll("[data-ivok]").forEach(b => b.onclick = () => decide(b.dataset.ivok, true));
  box.querySelectorAll("[data-ivno]").forEach(b => b.onclick = () => decide(b.dataset.ivno, false));
}
/* ---------- 인터뷰 담당: 눌러서 여는 시간표 (KST · 30분) ----------
   인터뷰 탭: 날짜별 (이번 주/다음 주…) · 칸을 누르거나 끌면 인터뷰 시간이 열리고/닫힘 · 예약된 칸은 학생 이름
   수업 탭: 매주 반복되는 수업 가능 시간 → english-class-share/availability.json (매칭에 씀) */
OB.wk = 0; OB.avail = null;
function weekStart(off){ const now = new Date(Date.now() + 9 * 3600e3); const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + off * 7); return d; }
const ymd = d => d.toISOString().slice(0, 10);
async function loadAvail(){ try { const g = await ghGet(SHARE_REPO, "availability.json"); OB.avail = (g.data && g.data.users) || {}; } catch(e) { OB.avail = {}; } }
function renderHostGrid(){
  const box = $("ivGridBox"); if (!box) return;
  const wk = OB.ivTab === "wk";
  if (wk && !OB.avail){ box.innerHTML = `<div class="hint">…</div>`; loadAvail().then(renderHostGrid); return; }
  const ws = weekStart(OB.wk), days = Array.from({length: 7}, (_, i) => { const d = new Date(ws); d.setUTCDate(d.getUTCDate() + i); return d; });
  const now = Date.now(), booked = {}; OB.iv.books.filter(b => b.status !== "cancel").forEach(b => { const s = slotById(b.slot); if (s) booked[s.at] = b; });
  const open = new Set(OB.iv.slots.map(s => s.at)), mine = new Set((OB.avail && OB.avail[me()] && OB.avail[me()].weekly) || []);
  const locLbl = r => { if (!abroad()) return ""; const ms = kstMs(`${ymd(days[0])} ${obHM(r)}`); return `<small>${localTxt(ms).split(" ")[1]}</small>`; };
  const head = wk ? OB_DAYS.map((w, i) => `<div class="hh ${i === 6 ? "sun" : ""}">${tr2(w[0], w[1])}</div>`).join("")
    : days.map((d, i) => `<div class="hh ${i === 6 ? "sun" : ""}">${tr2(OB_DAYS[i][0], OB_DAYS[i][1])}<br><small>${d.getUTCMonth() + 1}/${d.getUTCDate()}</small></div>`).join("");
  const cells = Array.from({length: OB_ROWS}, (_, r) => `<div class="tm ${r % 2 ? "" : "hr"}">${r % 2 ? "" : obHM(r) + locLbl(r)}</div>` + days.map((d, i) => {
      if (wk){ const k = i + "-" + obHM(r); return `<button type="button" class="c ${r % 2 ? "half" : ""} ${mine.has(k) ? "on" : ""}" data-hk="${k}"></button>`; }
      const at = `${ymd(d)} ${obHM(r)}`, past = kstMs(at) < now + 30 * 60e3, bk = booked[at];
      return bk ? `<button type="button" class="c bk ${bk.status === "ok" ? "okb" : ""}" disabled title="${esc((bk.name || bk.student) + " · " + at)}">${esc(String(bk.name || bk.student).slice(0, 2))}</button>`
        : `<button type="button" class="c ${r % 2 ? "half" : ""} ${open.has(at) ? "on" : ""} ${past ? "past" : ""}" ${past ? "disabled" : ""} data-hk="${at}"></button>`; }).join("")).join("");
  box.innerHTML = `${wk ? `<p class="hint">${tr2("매주 수업할 수 있는 시간을 칠해 두세요 (KST). 학생 매칭에 쓰여요.", "Paint the times you can teach every week (KST). Used for matching students.")}</p>`
      : `<div class="ivnav"><button type="button" class="ghost sm" id="ivPrev" ${OB.wk <= 0 ? "disabled" : ""}>◀</button><b>${days[0].getUTCMonth() + 1}/${days[0].getUTCDate()} – ${days[6].getUTCMonth() + 1}/${days[6].getUTCDate()}</b><button type="button" class="ghost sm" id="ivNextW" ${OB.wk >= 7 ? "disabled" : ""}>▶</button>
         <span class="hint">${tr2("칸을 누르거나 쭉 끌면 15분 인터뷰 시간이 열려요 (KST)", "Tap or drag to open 15-min interview times (KST)")} · <span class="lg on"></span>${tr2("열림", "open")} <span class="lg bk"></span>${tr2("예약됨", "booked")}</span></div>`}
    <div class="obgw" id="hostGw"><div class="obgrid host" id="hostGrid"><div class="hh"></div>${head}${cells}</div></div>
    <div class="hint" id="hostSt"></div>`;
  const gw = $("hostGw"); gw.scrollTop = (9 - OB_H0) * 2 * 22;
  if ($("ivPrev")) $("ivPrev").onclick = () => { OB.wk--; renderHostGrid(); };
  if ($("ivNextW")) $("ivNextW").onclick = () => { OB.wk++; renderHostGrid(); };
  const g = $("hostGrid"), chg = new Map(); let paint = null;
  const setC = (c, on) => { c.classList.toggle("on", on); chg.set(c.dataset.hk, on); };
  g.addEventListener("pointerdown", e => { const c = e.target.closest(".c[data-hk]"); if (!c || c.disabled) return; e.preventDefault(); paint = !c.classList.contains("on"); setC(c, paint); });
  g.addEventListener("pointermove", e => { if (paint === null) return; const el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest && el.closest(".c[data-hk]"); if (c && !c.disabled && g.contains(c) && c.classList.contains("on") !== paint) setC(c, paint); });
  const done = async () => { if (paint === null) return; paint = null; if (!chg.size) return; const ch = new Map(chg); chg.clear(); $("hostSt").textContent = tr2("저장 중…", "Saving…");
    try {
      if (wk){ const r = await (async () => { const g2 = await ghGet(SHARE_REPO, "availability.json"); const o = g2.data && g2.data.users ? g2.data : {users:{}}; const cur = new Set((o.users[me()] && o.users[me()].weekly) || []);
          ch.forEach((on, k) => on ? cur.add(k) : cur.delete(k)); o.users[me()] = {weekly: [...cur].sort(), updatedAt: nowStamp()}; await ghPut(SHARE_REPO, "availability.json", o, `Availability: ${me()}`, g2.sha, null, true); return o; })(); OB.avail = r.users; }
      else { const r = await mutateShare("interviews.json", x => { const o = Object.assign({slots:[], books:[]}, x || {}); const taken = new Set(o.books.filter(b => b.status !== "cancel").map(b => b.slot));
          ch.forEach((on, at) => { const ex = o.slots.find(s => s.at === at); if (on && !ex) o.slots.push({id: "S" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at, by: me()}); if (!on && ex && !taken.has(ex.id)) o.slots = o.slots.filter(s => s !== ex); }); return o; }, `Interview slots by ${me()}`); OB.iv = r.data; }
      $("hostSt").textContent = tr2("✓ 저장했어요", "✓ Saved");
    } catch(e) { $("hostSt").textContent = tr2("저장 실패: ", "Save failed: ") + e.message; } };
  window.addEventListener("pointerup", done, {once: true});
  g.addEventListener("pointerup", () => setTimeout(done, 0));
}
window.addEventListener("focus", () => { if (isEditor() && (isIvTeacher() || document.body.classList.contains("onb"))){ obLoad().then(() => { if (isIvTeacher()) renderIvTeacher(); if (OB.mode === "wait") renderWait(); }); } });
