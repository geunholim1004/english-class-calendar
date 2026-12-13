/* ===================================================================
   메인 화면 Version 2 (2안): 시간 따라 바뀌는 한 장 — ① 예습 → ② 수업 → ③ 복습
   - 학생(수업 학생 포함)은 기본 Version 2, 선생님·마스터는 기본 예전 화면 + "✨ Version 2" 단추로 전환
   - 📌 오늘 할 일 띠 · 🎓 수업 띠(가까운 수업 카드 + 🎙 AI 연습) · 📅 달력 전체(달 골라 보기)
   - 데이터: english-class-share/practice.json  {users:{아이디:{"YYYY-MM-DD":분}}}   (AI 음성 코치가 기록)
             english-class-share/coach-picks.json {log:[["YYYY-MM-DD","아이디","코치"],...]} (최근 30일, 하루 1회)
   app.js 다음에 읽는 일반 스크립트 — app.js 의 전역(zTL, zC, feedback, requests …)을 그대로 씀
   =================================================================== */
const H2 = { practice: {}, picks: [], loaded: false, months: null, seed: Math.random() };
const H2_KEY = "eng-class-home-v2", H2_CAL = "eng-class-home-v2-cal", H2_COACH = "eng-class-home-v2-coach";
const H2_CO = [{k:"emma",n:"Emma",g:"f",f:"🇺🇸"},{k:"sophie",n:"Sophie",g:"f",f:"🇬🇧"},{k:"clara",n:"Clara",g:"f",f:"🇨🇦"},{k:"luna",n:"Luna",g:"f",f:"🇦🇺"},{k:"maya",n:"Maya",g:"f",f:"🇺🇸"},{k:"noah",n:"Noah",g:"m",f:"🇨🇦"},{k:"leo",n:"Leo",g:"m",f:"🇦🇺"}];
const h2Ko = () => (typeof lang === "undefined" || lang !== "en");
const h2T = (ko, en) => h2Ko() ? ko : en;
const h2Student = () => isEditor() && (isStudent() || inClassStudents());
function h2On(){
  if (!isEditor() || isQuiet()) return false;
  let v = null; try { v = localStorage.getItem(H2_KEY); } catch(e) {}
  return v === null ? h2Student() : v === "1";
}
function h2Set(on){ try { localStorage.setItem(H2_KEY, on ? "1" : "0"); } catch(e) {} render(); }

/* ---------- 데이터 ---------- */
async function h2Load(){
  if (!isEditor() || H2.loaded) return; H2.loaded = true;
  try { const [p, c] = await Promise.all([ghGet(SHARE_REPO, "practice.json").catch(() => ({})), ghGet(SHARE_REPO, "coach-picks.json").catch(() => ({}))]);
    H2.practice = (p && p.data && p.data.users) || {}; H2.picks = (c && c.data && c.data.log) || []; } catch(e) {}
  render();
}
// 누구의 연습 기록을 보여 줄지: 학생은 나, 선생님은 수업 학생(설정 "수업 학생"의 첫 아이디)
function h2Who(){
  if (isMaster()) return "master";
  if (isTeacher() && !inClassStudents()){ const m = String(($("members") && $("members").value) || "").split(/[\s,]+/).filter(Boolean)[0]; return (m || "").toLowerCase(); }
  return String(auth.login || "").toLowerCase();
}
const h2PracMap = () => H2.practice[h2Who()] || {};
const h2Today = () => fmt(new Date(Date.now() + 9 * 3600e3)).slice(0, 10);   // KST 날짜
function h2Streak(){ const P = h2PracMap(); let n = 0, d = new Date(Date.now() + 9 * 3600e3);
  if (!P[fmt(d)]) d = new Date(+d - 864e5);
  while (P[fmt(d)]){ n++; d = new Date(+d - 864e5); } return n; }
function h2Rank(){
  const since = fmt(new Date(Date.now() - 30 * 864e5)), seen = {}, sc = {};
  (H2.picks || []).forEach(r => { if (!Array.isArray(r) || r[0] < since) return; const k = r.join("|"); if (seen[k]) return; seen[k] = 1; sc[r[2]] = (sc[r[2]] || 0) + 1; });
  const rnd = k => { let h = 0; for (const ch of k + H2.seed) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0) / 4294967296; };
  const has = Object.keys(sc).length > 0;
  const R = H2_CO.slice().sort((a, b) => has ? ((sc[b.k] || 0) - (sc[a.k] || 0)) || (rnd(a.k) - rnd(b.k)) : rnd(a.k) - rnd(b.k));
  return {R, sc, has};
}
function h2Four(){ const {R} = h2Rank(); return R.filter(c => c.g === "f").slice(0, 2).concat(R.filter(c => c.g === "m").slice(0, 2)).sort((a, b) => R.indexOf(a) - R.indexOf(b)); }
function h2Coach(){ let k = ""; try { k = localStorage.getItem(H2_COACH) || ""; } catch(e) {} return H2_CO.find(c => c.k === k) || h2Rank().R[0]; }

/* ---------- 지금 단계 ---------- */
function h2Stage(){
  if (!zC || !zTL.length) return {k: "none"};
  const dur = (zC.dur || 25) * 60e3, now = Date.now();
  const cur = zoomUrl() ? zCurrent() : null; if (cur) return {k: "live", s: cur};
  const last = zTL.filter(s => (s.act === "plan" || s.act === "done") && zStart(s) + dur <= now).sort((a, b) => zStart(b) - zStart(a))[0];
  if (last && now - (zStart(last) + dur) < 12 * 3600e3) return {k: "post", s: last, next: zNext()};
  const nx = zNext(); return nx ? {k: "pre", s: nx} : {k: "none"};
}
function h2Ago(ms){ const m = Math.max(0, Math.round(ms / 60e3)), h = Math.floor(m / 60), d = Math.floor(h / 24);
  return d >= 1 ? h2T(`${d}일 ${h % 24}시간`, `${d}d ${h % 24}h`) : h ? h2T(`${h}시간 ${m % 60}분`, `${h}h ${m % 60}m`) : h2T(`${m}분`, `${m}m`); }
function h2Exprs(s){ const f = s && feedback[s.id]; if (!f || !f.expr) return [];
  return String(f.expr).split(/[,\n;·/]+/).map(x => x.trim()).filter(Boolean).slice(0, 3); }

/* ---------- 🏠 한 장 카드 (Zoom 카드 자리) ---------- */
function h2Media(c){ return `<video class="h2v" src="voice-coach/teachers/video/${c.k}-listen.mp4?v=${c.k==='sophie'?'s3':'hq'}" poster="voice-coach/teachers/video/${c.k}-poster.jpg?v=${c.k==='sophie'?'s3':'hq'}" muted loop playsinline autoplay preload="metadata" aria-hidden="true"></video>`; }
function h2Faces(){ const {R, has} = h2Rank(), me = h2Coach();
  return `<div class="h2faces"><span class="lb">${h2T("AI 코치", "AI coach")}</span>${h2Four().map(c => { const r = R.indexOf(c);
    return `<button type="button" class="h2f ${c.k === me.k ? "on" : ""}" data-h2c="${c.k}" title="${c.n}"><img src="voice-coach/teachers/thumbs/${c.k}.jpg?v=6" alt="">${has && r < 3 ? `<i class="r${r + 1}">${["🥇","🥈","🥉"][r]}</i>` : ""}<span>${c.n}</span></button>`; }).join("")}
    <span class="h2rk">${has ? `👑 ${R[0].n} ${h2T("인기 1위", "most popular")}` : h2T("처음이라 랜덤으로 골랐어요", "Picked at random for now")}</span></div>`; }
function h2Mini(k){ const i = ["pre","live","post"].indexOf(k); return `<div class="h2mini">${[0,1,2].map(j => `<span class="${j <= i ? "on" : ""}"></span>`).join("")}</div>`; }
function h2Steps(i){ return `<div class="h2steps">${[h2T("① 예습","① Prep"),h2T("② 수업","② Class"),h2T("③ 복습","③ Review")].map((x, j) => `<span class="${j === i ? "on" : j < i ? "ok" : ""}">${j < i ? "✓ " : ""}${x}</span>`).join("")}</div>`; }
function h2Side(c){ return `<div class="h2side">${h2Media(c)}<div class="nm">🤖 AI · ${c.n} ${c.f}</div></div>`; }
function h2Hero(){
  const st = h2Stage(); if (st.k === "none") return null;
  const c = h2Coach(), P = h2PracMap(), todayMin = P[h2Today()] || 0, streak = h2Streak(), s = st.s, dur = zC.dur || 25, url = zoomUrl();
  const range = `${labelOf(s)} · ${s.time}–${endHM(s.time, dur)}`;
  if (st.k === "live"){
    if (isTeacher() && !inClassStudents()) return null;                 // 선생님은 예전 Zoom 카드(입장 표시) 그대로
    const started = Date.now() >= zStart(s), w = zWho("sub");
    return `<div class="h2hero pre o1">${h2Side(c)}<div class="h2main">${h2Steps(1)}
      <h3>${started ? h2T("Zoom 수업 중이에요 · 지금 들어가세요", "Your Zoom class is on · join now") : h2T("곧 Zoom 수업 · 들어갈 시간이에요", "Zoom class soon · time to join")}</h3>
      <div class="m">${todayMin ? h2T(`예습 ${todayMin}분 했어요 · 이제 수업에 들어가요!`, `${todayMin} min of prep done · time for class!`) : h2T("예습한 표현을 수업에서 써 보세요", "Try the expressions you practised")}</div>
      <div class="h2z"><div class="t">🎥 <b>Zoom ${esc(range)}</b><br>${w ? h2T(`선생님 입장 ✓ ${esc(String(w.at || "").slice(11, 16))}`, `Teacher is in ✓`) : h2T("입장 열림 · 선생님을 기다리는 중", "Open · waiting for teacher")}${zMeIn() ? " · " + h2T("나 입장함", "You're in") : ""}</div>
      <button type="button" class="zb open" data-h2join="1">🎥 ${h2T("Zoom 입장", "Join Zoom")}</button></div></div></div>`;
  }
  if (st.k === "pre"){
    const open = zStart(s) - 5 * 60e3, today = fmt(s.d) === h2Today();
    const zl = !url ? "" : `<div class="h2z"><div class="t">🎥 <b>Zoom ${esc(today ? range : `${sdate(s.d)}(${t("dow")[s.d.getUTCDay()]}) ${range}`)}</b><br>${h2T("입장까지", "Opens in")} <b class="cd zcd" data-at="${open}">${zCountdown(open - Date.now())}</b>${streak ? ` · 🔥 ${h2T(`연속 ${streak}일`, `${streak}-day streak`)}` : ""}</div>
      <span class="zb lock">🔒 ${hm2(open)} ${h2T("열림", "opens")}</span></div>`;
    return `<div class="h2hero pre o1">${h2Side(c)}<div class="h2main">${h2Steps(0)}
      <h3>${esc(h2T(`AI 코치 ${c.n}와 수업 전 예습`, `Prep with AI coach ${c.n} before class`))}</h3>
      <div class="m">${h2T("수업 전 15분이면 충분해요", "15 minutes before class is enough")} · ${h2T(`오늘 ${todayMin}분`, `${todayMin} min today`)}</div>
      <a class="act" href="voice-coach/?t=${c.k}">${todayMin ? h2T("▶ 이어서 예습하기", "▶ Keep practising") : h2T("▶ 예습 시작", "▶ Start prep")}</a>${zl}</div></div>`;
  }
  // post: 수업 끝 → 복습 (선생님은 피드백 쓰기)
  const fb = feedback[s.id], ex = h2Exprs(s), nx = st.next;
  const foot = `<div class="h2z"><div class="t">${fb ? "📝 " + h2T("선생님 피드백 도착", "Feedback arrived") : "✍ " + h2T("선생님 피드백 기다리는 중", "Waiting for feedback")}${nx ? ` · ${h2T("다음 수업", "Next class")} <b>${sdate(nx.d)}(${t("dow")[nx.d.getUTCDay()]}) ${nx.time}</b>` : ""}</div></div>`;
  if (fbWriter() && !fb) return `<div class="h2hero post"><div class="h2main">${h2Steps(2)}
      <h3>${h2T("오늘 수업 피드백을 남겨 주세요", "Please leave today's feedback")}</h3><div class="m">${h2T("학생은 이 피드백 표현으로 AI 복습을 해요", "Students review these expressions with the AI coach")} · ${labelOf(s)}</div>
      <button type="button" class="act" data-h2fb="${esc(s.id)}">✍ ${h2T("피드백 쓰기", "Write feedback")}</button></div></div>`;
  const q = ex.length ? `&review=1&ex=${encodeURIComponent(ex.join("|"))}` : "&review=1";
  return `<div class="h2hero post o1">${h2Side(c)}<div class="h2main">${h2Steps(2)}
    <h3>${esc(ex.length ? h2T(`오늘 표현 ${ex.length}개, AI 코치 ${c.n}와 5분 복습`, `Review ${ex.length} expressions with AI coach ${c.n}`) : h2T(`AI 코치 ${c.n}와 5분 복습`, `5-minute review with AI coach ${c.n}`))}</h3>
    <div class="m">${ex.length ? ex.map(esc).join(" · ") : h2T("선생님 피드백이 오면 그 표현으로 복습할 수 있어요", "When feedback arrives you can review its expressions")}</div>
    <a class="act" href="voice-coach/?t=${c.k}${q}">▶ ${h2T("5분 복습 시작", "Start 5-min review")}</a>${foot}</div></div>`;
}
const hm2 = ms => { const p = kstParts(new Date(ms)); return `${p.hour}:${p.minute}`; };

/* ---------- 📌 오늘 할 일 ---------- */
function h2Todo(){
  const items = [];
  const S = zTL || [], done = S.filter(s => s.act === "done"), due = done.filter(s => !feedback[s.id]);
  if (due.length) items.push(fbWriter() ? ["red", "fbCard", `✍ ${h2T("피드백 작성", "Write feedback")} ${due.length}`] : ["red", "fbCard", `✍ ${h2T("선생님 피드백 대기", "Feedback pending")} ${due.length}`]);
  const pend = (requests || []).filter(r => r.status === "pending");
  if (pend.length) items.push(["amb", (isMaster() || isTeacher()) && $("pendCard") && $("pendCard").style.display !== "none" ? "pendCard" : "myreq", `🔁 ${h2T("변경 요청", "Change request")} ${pend.length}`]);
  const b = $("banner"); if (b && b.classList.contains("warn")) items.push(["amb", "banner", `💵 ${h2T("정산 안내", "Payment due")}`]);
  return items;
}
function h2RenderTodo(){
  let bar = $("h2Todo");
  if (!bar){ bar = document.createElement("div"); bar.id = "h2Todo"; bar.className = "h2todo"; $("zCard").before(bar); }
  const it = h2On() ? h2Todo() : [];
  bar.style.display = it.length ? "" : "none";
  bar.innerHTML = `<span class="t">📌 ${h2T("오늘 할 일", "To do")}</span>` + it.map(([c, go, tx]) => `<button type="button" class="${c}" data-h2go="${go}">${esc(tx)}</button>`).join("");
}

/* ---------- 🎓 수업 띠 + 📅 달력 전체 ---------- */
function h2Tile(s, i, all){
  const C = zC, prev = all[i - 1], key = fmt(s.d), from = prev ? fmt(prev.d) : fmt(new Date(+s.d - 7 * 864e5)), P = h2PracMap();
  const days = Object.keys(P).filter(d => d > from && d <= key && P[d] > 0).length, past = fmt(s.d) <= h2Today();
  const today = fmt(s.d) === h2Today(), pend = pendingFor(s.id), fb = feedback[s.id];
  const z = s.act === "done" ? `✓ ${h2T("수업 완료", "Done")}` : s.act === "plan" ? (today ? `${h2T("오늘", "Today")} ${s.time}` : `${s.time} ${h2T("예정", "planned")}`) : statusText(s);
  const N = C && C.N, alert = all.length > N ? all[all.length - N - 1] : null;
  return `<button type="button" class="h2tile ${s.act} ${today ? "today" : ""} ${alert === s ? "pay" : ""}" data-h2d="${key}">
    <div class="d">${sdate(s.d)}<small>(${t("dow")[s.d.getUTCDay()]})</small></div><div class="r z">🎥 ${labelOf(s)} · ${esc(z)}</div>
    <div class="r ${days ? "a" : "n"}">🎙 ${days ? h2T(`연습 ${days}일`, `Practised ${days}d`) : past ? h2T("연습 없음", "No practice") : h2T("연습 전", "Not yet")}</div>
    ${pend ? `<div class="r w">⏳ ${h2T("요청 확인 중", "Request pending")}</div>` : ""}${s.act === "done" ? `<div class="r f">${fb ? "📝 " + h2T("피드백", "Feedback") : "✍ " + h2T("피드백 대기", "Feedback due")}</div>` : ""}
    ${alert === s ? `<div class="r p">💵 ${h2T("정산 알림", "Payment notice")}</div>` : ""}</button>`;
}
function h2RenderLessons(){
  let card = $("h2Lessons");
  if (!card){ card = document.createElement("div"); card.id = "h2Lessons"; card.className = "card h2lessons"; $("zCard").after(card); }
  if (!h2On() || !zTL.length){ card.style.display = "none"; return; }
  card.style.display = "";
  const all = zTL.slice(), dn = all.filter(s => s.act === "done").length, open = h2CalOpen();
  const P = h2PracMap(), wk = []; for (let i = 6; i >= 0; i--){ const d = fmt(new Date(Date.now() + 9 * 3600e3 - i * 864e5)); wk.push(P[d] > 0); }
  card.innerHTML = `<div class="h2hd"><h2>🎓 ${h2T("수업", "Classes")}</h2><span class="h2prog"><b>${dn}/${all.length}</b><span class="dots">${all.map(s => `<i class="${s.act === "done" ? "done" : fmt(s.d) === h2Today() ? "today" : ""}"></i>`).join("")}</span></span>
      <button type="button" class="h2calbtn ${open ? "on" : ""}" id="h2CalBtn">📅 ${open ? h2T("달력 접기", "Hide calendar") : h2T("달력 전체", "Full calendar")}</button></div>
    <div class="h2strip" id="h2Strip">${all.map((s, i) => h2Tile(s, i, all)).join("")}</div>
    <div class="h2week">${h2T("최근 7일 AI 연습", "AI practice, last 7 days")} ${wk.map(x => `<i class="${x ? "on" : ""}"></i>`).join("")} <b>${wk.filter(Boolean).length}${h2T("일", "d")}</b>${h2Streak() ? ` · 🔥 ${h2T(`연속 ${h2Streak()}일`, `${h2Streak()}-day streak`)}` : ""}</div>`;
  const strip = $("h2Strip"), k = all.findIndex(s => s.act === "plan" && zStart(s) + (zC.dur || 25) * 60e3 > Date.now()), el = strip.children[Math.max(0, k - 1)];
  if (el && !strip.dataset.scrolled){ strip.scrollLeft = el.offsetLeft - strip.offsetLeft; strip.dataset.scrolled = "1"; }
}
const h2CalOpen = () => { try { return localStorage.getItem(H2_CAL) === "1"; } catch(e) { return false; } };
function h2SetCal(on){ try { localStorage.setItem(H2_CAL, on ? "1" : "0"); } catch(e) {} h2ApplyCal(); h2RenderLessons(); }
function h2ApplyCal(){
  const cc = $("calcard"); if (!cc) return;
  const v2 = h2On(); cc.classList.toggle("h2hide", v2 && !h2CalOpen());
  let chips = $("h2Months");
  if (!chips){ chips = document.createElement("div"); chips.id = "h2Months"; chips.className = "h2months"; cc.querySelector(".calhead").after(chips); }
  const boxes = [...cc.querySelectorAll("#months-wrap .month")];
  if (!v2){ chips.style.display = "none"; boxes.forEach(b => b.style.display = ""); return; }
  const names = boxes.map(b => b.querySelector("h3").textContent.trim());
  if (!H2.months) H2.months = names.slice();           // 처음엔 전부
  H2.months = H2.months.filter(n => names.includes(n)); if (!H2.months.length) H2.months = names.slice();
  const all = H2.months.length === names.length;
  chips.style.display = "";
  chips.innerHTML = names.map(n => `<button type="button" data-h2m="${esc(n)}" class="${H2.months.includes(n) ? "on" : ""}">${esc(n.replace(/^\d{4}[^\d]+/, ""))}</button>`).join("") + `<button type="button" data-h2m="*" class="${all ? "on" : ""}">${h2T("전체", "All")}</button>`;
  boxes.forEach((b, i) => b.style.display = H2.months.includes(names[i]) ? "" : "none");
}
function h2OpenDay(key){
  h2SetCal(true);
  const cell = document.querySelector(`#months-wrap .day[data-date="${key}"]`); if (!cell) return;
  const mb = cell.closest(".month"), nm = mb && mb.querySelector("h3").textContent.trim();
  if (nm && H2.months && !H2.months.includes(nm)){ H2.months.push(nm); h2ApplyCal(); }
  cell.scrollIntoView({behavior: "smooth", block: "center"});
  cell.classList.remove("h2flash"); void cell.offsetWidth; cell.classList.add("h2flash");
  const it = cell.querySelector(".it"); if (it && it.onclick && !it.classList.contains("zlive")) setTimeout(() => it.click(), 350);
}

/* ---------- 버전 단추 ---------- */
function h2RenderSwitch(){
  let b = $("h2Switch");
  if (!b){ b = document.createElement("button"); b.id = "h2Switch"; b.type = "button"; b.className = "h2switch"; b.onclick = () => h2Set(!h2On()); $("zCard").before(b); }
  b.style.display = (isEditor() && !isQuiet()) ? "" : "none";
  b.textContent = h2On() ? h2T("↩ 예전 화면으로", "↩ Classic view") : h2T("✨ Version 2 (새 화면) 보기", "✨ Try Version 2");
  b.classList.toggle("v2", h2On());
}

/* ---------- app.js 에 끼우기 ---------- */
const h2RenderZ0 = renderZCard;
renderZCard = function(){
  h2RenderZ0();
  const box = $("zCard"); if (!box || !h2On() || box.style.display === "none") { if (box) box.classList.remove("h2"); return; }
  const h = h2Hero(); box.classList.toggle("h2", !!h);
  if (!h) return;                                          // 수업 중(live)·링크 없음은 예전 카드 그대로 (큰 입장 단추·입장 표시)
  const playing = box.querySelector(".h2v"), same = playing && box.dataset.h2c === h2Coach().k && box.dataset.h2s === h2Stage().k;
  if (same){ const tmp = document.createElement("div"); tmp.innerHTML = h; const nv = tmp.querySelector(".h2v"); if (nv) nv.replaceWith(playing); box.innerHTML = ""; box.append(...tmp.childNodes); }
  else box.innerHTML = h;
  box.insertAdjacentHTML("beforeend", h2Faces());
  box.dataset.h2c = h2Coach().k; box.dataset.h2s = h2Stage().k;
};
const h2Render0 = render;
render = function(){
  h2Render0();
  try { h2RenderSwitch(); h2RenderTodo(); h2RenderLessons(); h2ApplyCal(); document.body.classList.toggle("homev2", h2On()); if (!H2.loaded && isEditor()) h2Load(); } catch(e) { console.warn("home v2", e); }
};
// 달력 안의 수업을 여는 동작은 달력이 접혀 있으면 먼저 펼침
["selectSession", "openReq", "openFb", "openAdd"].forEach(fn => { const f0 = window[fn]; if (typeof f0 !== "function") return;
  window[fn] = function(...a){ if (h2On() && a[0] && !h2CalOpen()) h2SetCal(true); return f0.apply(this, a); }; });
document.addEventListener("click", e => {
  const c = e.target.closest("[data-h2c]"); if (c){ try { localStorage.setItem(H2_COACH, c.dataset.h2c); } catch(x) {} renderZCard(); return; }
  if (e.target.closest("#h2CalBtn")){ h2SetCal(!h2CalOpen()); if (h2CalOpen()) $("calcard").scrollIntoView({behavior: "smooth", block: "start"}); return; }
  const m = e.target.closest("[data-h2m]"); if (m){ const all = [...document.querySelectorAll("#months-wrap .month h3")].map(h => h.textContent.trim()), n = m.dataset.h2m;
    if (n === "*") H2.months = H2.months && H2.months.length === all.length ? [all[0]] : all.slice();
    else H2.months = H2.months.includes(n) ? (H2.months.length > 1 ? H2.months.filter(x => x !== n) : H2.months) : all.filter(x => H2.months.includes(x) || x === n);
    h2ApplyCal(); return; }
  const d = e.target.closest("[data-h2d]"); if (d){ h2OpenDay(d.dataset.h2d); return; }
  const fb = e.target.closest("[data-h2fb]"); if (fb){ openFb(fb.dataset.h2fb); return; }
  if (e.target.closest("[data-h2join]")){ const cur = zCurrent(); if (cur) joinZoom(cur); return; }
  const g = e.target.closest("[data-h2go]"); if (g){ const id = g.dataset.h2go, el = id === "myreq" ? document.querySelector(".myreqcard") : $(id);
    if (el){ el.scrollIntoView({behavior: "smooth", block: "center"}); el.classList.remove("h2flash"); void el.offsetWidth; el.classList.add("h2flash"); } }
});
// 시간이 지나 단계가 바뀌면(예습→수업→복습) 다시 그림
setInterval(() => { if (!h2On()) return; const k = h2Stage().k; if (k !== H2.lastStage){ H2.lastStage = k; render(); } }, 30e3);

// app.js 가 처음 그린 다음에 이 파일이 읽히므로 한 번 더 그림
try { render(); } catch(e) {}

/* ---------- ⏰ Zoom 수업 시간 알림 (zoom-alert.js) 에 다음 수업 알려 주기 ---------- */
function h2ZoomNext(){
  try {
    const who = isEditor() && (!isTeacher() || inClassStudents());
    const url = zoomUrl(), s = url && who ? (zCurrent() || zNext()) : null;
    if (!s){ localStorage.removeItem("eng-class-zoom-next"); return; }
    const v = JSON.stringify({start: zStart(s), dur: (zC && zC.dur) || 25, url, key: zKey(s), teacher: ""});
    if (localStorage.getItem("eng-class-zoom-next") !== v) localStorage.setItem("eng-class-zoom-next", v);
  } catch(e) {}
}
const h2Render1 = render;
render = function(){ h2Render1(); h2ZoomNext(); };
// 달력에서 직접 Zoom 에 들어가면 같은 수업 알림은 다시 안 띄움
const h2Join0 = joinZoom;
joinZoom = function(s){ try { localStorage.setItem("eng-class-zoom-alert-done", zKey(s)); } catch(e) {} return h2Join0(s); };
// 알림에서 (자동)입장할 때: 입장 기록만 남김 (이동은 zoom-alert.js 가 같은 탭에서)
window.addEventListener("zoom-alert:join", e => { const k = e.detail && e.detail.key, s = zTL.find(x => zKey(x) === k); if (!s) return;
  const me = {role: isTeacher() ? "sub" : "master", name: (auth && auth.name) || (isMaster() ? "Edward" : auth.login), at: nowStamp()};
  (async () => { try { const g = await ghGet(SHARE_REPO, "live.json"); const d = g.data && g.data.key === k ? g.data : {key: k, in: {}}; d.in = d.in || {}; d.in[auth.login] = me;
    await ghPut(SHARE_REPO, "live.json", d, `Zoom join ${k} by ${auth.login} (auto)`, g.sha); } catch(x) {} })();
  try { logActivity("zoom", k); } catch(x) {} });
try { h2ZoomNext(); } catch(e) {}
