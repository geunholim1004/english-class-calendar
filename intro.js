/* 로그인 전 첫 화면 (시안 A): 문구(한/영) + 단추 연결. app.js 의 로그인·등록 요청 창을 그대로 씀 */
(function(){
  const TX = {
    ko: {login:"로그인", h1:"매주 일요일,<br>영어가 <em>자신 있어지는</em><br>25분.",
      lead:"원어민 선생님과의 Zoom 수업 전에는 AI 코치와 예습하고, 수업 후에는 오늘 배운 표현으로 복습해요. 수업 일정·수업료·피드백이 한 곳에 정리됩니다.",
      stu:"학생으로 지원하기", stuS:"레벨 테스트 · 원하는 시간 선택", tea:"선생님으로 지원하기", teaS:"가능 시간 등록 · 인터뷰",
      have:"이미 아이디가 있나요?", loginArrow:"로그인 →", app:"📲 앱 설치", b1h:"AI 코치 Luna", b2h:"오늘 복습 표현",
      s1:"① 예습", s1d:"수업 전 15분, 영상 AI 코치와 오늘 주제로 대화", s2:"② Zoom 수업", s2d:"원어민 선생님과 1:1 25분 · 시간 맞춰 자동 안내", s3:"③ 복습", s3d:"선생님 피드백 표현으로 AI와 5분 복습"},
    en: {login:"Log in", h1:"Every Sunday,<br><em>25 minutes</em> that make<br>you confident.",
      lead:"Prepare with a video AI coach before your Zoom class with a native teacher, then review today's expressions afterwards. Schedule, fees and feedback — all in one place.",
      stu:"Apply as a student", stuS:"Level test · pick your time", tea:"Apply as a teacher", teaS:"Share availability · interview",
      have:"Already have an ID?", loginArrow:"Log in →", app:"📲 Get the app", b1h:"AI coach Luna", b2h:"Today's review",
      s1:"① Prep", s1d:"15 minutes with a video AI coach on today's topic", s2:"② Zoom class", s2d:"25-minute 1:1 with a native teacher · reminders on time", s3:"③ Review", s3d:"5-minute AI review using your teacher's feedback"}
  };
  /* 선생님 전용 첫 화면 (시연): ?intro=teacher 로 미리 보기. LIVE=true 로 바꾸면 이 기기에서 마지막으로
     로그인한 사람이 TEACHERS 에 있을 때 자동으로 보임 (로그인 전 화면이라 '이 기기의 마지막 로그인'으로 구분) */
  const LIVE = true, LAST = "eng-class-last-id", LASTN = "eng-class-last-name", DANIEL = {n:"Daniel Yulin", id:"@t.danel", tag:"T.Daniel"}, TEACHERS = {"t.danel": DANIEL, "edward1004": DANIEL, "t.edward": DANIEL, "t.edward100": DANIEL}   // Edward(T.edward)도 Daniel 화면 확인용;
  TX.ko.t = {h1:"다시 오신 걸 환영해요,<br><em>{n} 선생님</em>.", eye:"Teacher's room · 선생님 전용",
    lead:"이번 주 수업 시간을 확인하고, 수업 후 피드백을 남겨 주세요. 학생은 선생님의 피드백으로 복습해요.",
    login:"{n} 선생님으로 로그인 →", other:"{n} 선생님이 아닌가요? 일반 화면 보기",
    s1:"① 수업 확인", s1d:"이번 주 수업 시간과 일정 변경 요청", s2:"② Zoom 수업", s2d:"25분 1:1 · 시간 맞춰 자동 안내", s3:"③ 피드백", s3d:"오늘 표현을 남기면 학생이 복습해요"};
  TX.en.t = {h1:"Welcome back,<br><em>Teacher {n}</em>.", eye:"Teacher's room",
    lead:"Check this week's class, then leave feedback after class. Your student reviews it before the next lesson.",
    login:"Log in as {n} →", other:"Not {n}? Show the regular page",
    s1:"① Check class", s1d:"This week's time and any schedule requests", s2:"② Teach on Zoom", s2d:"25-minute 1:1 · reminders on time", s3:"③ Feedback", s3d:"Leave today's expressions for your student to review"};
  TX.ko.u = {eye:"Welcome back · 다시 오셨네요", h1:"다시 오신 걸 환영해요,<br><em>{n}</em>님.",
    lead:"오늘도 AI 코치와 예습하고, 수업 일정과 피드백을 확인해 보세요.", login:"{n}님으로 로그인 →", sub:"수업 · AI 코치 · 피드백",
    other:"{n}님이 아닌가요? 처음 화면 보기"};
  TX.en.u = {eye:"Welcome back", h1:"Welcome back,<br><em>{n}</em>.",
    lead:"Warm up with your AI coach, then check your class schedule and feedback.", login:"Log in as {n} →", sub:"Class · AI coach · Feedback",
    other:"Not {n}? Show the regular page"};
  const q = new URLSearchParams(location.search).get("intro");
  // Daniel 링크: 아직 앱이 없으면 Daniel 맞춤 설치 화면부터 (설치된 앱이나 '웹으로 열기'를 누른 경우는 그대로)
  try {
    const P = new URLSearchParams(location.search), app = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (q === "teacher" && !app && !P.has("web") && !P.has("app")) { location.replace("install.html?intro=teacher"); return; }
  } catch(e) {}
  try { if (q === "teacher") localStorage.setItem("eec-intro", "teacher"); else if (q === "normal") localStorage.removeItem("eec-intro"); } catch(e) {}
  let memT = false; try { memT = localStorage.getItem("eec-intro") === "teacher"; } catch(e) {}
  let tName = (q === "teacher" || (memT && q !== "normal")) ? TEACHERS["t.danel"] : null;
  let who = null;   // 이 기기에서 마지막으로 로그인한 일반 사용자 (이름 또는 아이디) → 개인 환영 인사
  try { const id = localStorage.getItem(LAST); if (!tName && q !== "normal" && id && !TEACHERS[id]) who = localStorage.getItem(LASTN) || id; } catch(e) {}
  let isTea = false;   // Daniel 기기: 일반 화면에서도 '선생님으로 지원하기' 숨김 (바로 적용)
  try { const id = localStorage.getItem(LAST); isTea = !!TEACHERS[id]; if (!tName && LIVE && q !== "normal" && TEACHERS[id]) tName = TEACHERS[id]; } catch(e) {}
  new MutationObserver(() => { try { if (!document.body.classList.contains("locked") && typeof auth !== "undefined" && auth && auth.login) localStorage.setItem(LAST, String(auth.login)); if (auth.name) localStorage.setItem(LASTN, String(auth.name)); } catch(e) {} })
    .observe(document.body, {attributes: true, attributeFilter: ["class"]});
  function teacher(t){
    const box = document.getElementById("intro"), T = t.t, f = x => x.replace(/\{n\}/g, tName.n);
    document.body.classList.add("intro-tea");
    const lg = box.querySelector(".in-logo"); if (lg) lg.innerHTML = "Edward <i>English</i>";   // 선생님 화면: 'Coach' 빼기
    const cl = box.querySelector(".in-collage");   // AI 코치 얼굴·말풍선 대신 수업 일정 카드
    if (cl) { cl.classList.add("tcal");
      const E = t === TX.en, D = E ? ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"] : ["일","월","화","수","목","금","토"];
      cl.innerHTML = `<div class="tc-card"><div class="tc-h">📅 ${E ? "Weekly class" : "매주 수업"}</div><div class="tc-days">${D.map((d, i) => `<span class="${i ? "" : "on"}">${d}</span>`).join("")}</div>
        <div class="tc-row"><b>17:00</b><span>${E ? "Korea time · 25 min · Zoom 1:1" : "한국 시간 · 25분 · Zoom 1:1"}</span></div>
        <div class="tc-row"><b>✍</b><span>${E ? "Feedback after each class" : "수업마다 피드백"}</span></div></div>`; }
    box.querySelector(".in-eye").textContent = T.eye;
    box.querySelector('[data-it="h1"]').innerHTML = f(T.h1);
    box.querySelector('[data-it="lead"]').textContent = T.lead;
    ["s1","s1d","s2","s2d","s3","s3d"].forEach(k => { box.querySelector(`[data-it="${k}"]`).textContent = T[k]; });
    box.querySelector(".in-ctas").innerHTML = `<button type="button" class="in-cta s" data-in="login"><span class="ic">🧑‍🏫</span><b></b><span></span></button>`;
    box.querySelector(".in-ctas span:last-child").textContent = tName.id + " 🏷 " + tName.tag;
    box.querySelector(".in-ctas b").textContent = f(T.login);
    box.querySelector(".in-small").innerHTML = "";   // 'Not Daniel? 일반 화면' 링크 없앰 (일반 화면엔 AI 코치 소개가 있음)
    const ap = box.querySelector(".in-app"); if (ap) ap.href = "install.html?intro=teacher";
  }
  function greet(t){
    const box = document.getElementById("intro"), T = t.u, esc = x => String(x).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"), f = x => x.replace(/\{n\}/g, esc(who));
    box.querySelector(".in-eye").textContent = T.eye;
    box.querySelector('[data-it="h1"]').innerHTML = f(T.h1);
    box.querySelector('[data-it="lead"]').textContent = T.lead;
    box.querySelector(".in-ctas").innerHTML = `<button type="button" class="in-cta s" data-in="login"><span class="ic">👋</span><b></b><span></span></button>`;
    box.querySelector(".in-ctas b").innerHTML = f(T.login);
    box.querySelector(".in-ctas span:last-child").textContent = T.sub;
    const sm = box.querySelector(".in-small"); sm.innerHTML = `<button type="button" id="inNormal"></button>`; sm.firstChild.innerHTML = f(T.other);
  }
  document.addEventListener("click", e => { if (e.target.closest("#inNormal")) { tName = null; who = null; location.search = "?intro=normal"; } });
  const L = () => { try { const v = localStorage.getItem("eng-class-lang"); return v === "en" || (v === null && tName) ? "en" : "ko"; } catch(e) { return "ko"; } };
  function paint(){
    const box = document.getElementById("intro"); if (!box) return; const t = TX[L()];
    box.querySelectorAll("[data-it]").forEach(el => { const v = t[el.dataset.it]; if (v != null) el.innerHTML = v; });
    box.querySelectorAll("[data-inlang]").forEach(b => b.classList.toggle("on", b.dataset.inlang === L()));
    if (tName) teacher(t);
    else if (who) greet(t);
    else if (isTea) box.querySelectorAll('[data-in="tea"]').forEach(b => b.remove());
    const v = box.querySelector("video"); if (v && document.body.classList.contains("locked")) v.play().catch(() => {});
  }
  function reg(role){
    const r = document.getElementById("rrRole"); if (r) r.value = role;
    const b = document.getElementById("lockReg"); if (b) b.click();
    setTimeout(() => { const i = document.getElementById("rrName"); if (i) i.focus(); }, 60);
  }
  document.addEventListener("click", e => {
    const l = e.target.closest("[data-inlang]");
    if (l){ const top = document.querySelector(`.top .lang [data-lang="${l.dataset.inlang}"]`); if (top) top.click(); setTimeout(paint, 0); return; }
    const a = e.target.closest("[data-in]"); if (!a) return;
    if (a.dataset.in === "login"){ const b = document.getElementById("lockLogin"); if (b) b.click(); }
    else reg(a.dataset.in === "tea" ? "teacher" : "student");
  });
  document.querySelectorAll(".top .lang [data-lang]").forEach(b => b.addEventListener("click", () => setTimeout(paint, 0)));
  paint();
})();
