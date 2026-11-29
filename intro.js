/* 로그인 전 첫 화면 (시안 A): 문구(한/영) + 단추 연결. app.js 의 로그인·등록 요청 창을 그대로 씀 */
(function(){
  const TX = {
    ko: {login:"로그인", h1:"매주 일요일,<br>영어가 <em>자신 있어지는</em><br>25분.",
      lead:"원어민 선생님과의 Zoom 수업 전에는 AI 코치와 예습하고, 수업 후에는 오늘 배운 표현으로 복습해요. 수업 일정·수업료·피드백이 한 곳에 정리됩니다.",
      stu:"학생으로 지원하기", stuS:"레벨 테스트 · 원하는 시간 선택", tea:"선생님으로 지원하기", teaS:"가능 시간 등록 · 인터뷰",
      have:"이미 아이디가 있나요?", loginArrow:"로그인 →", b1h:"AI 코치 Luna", b2h:"오늘 복습 표현",
      s1:"① 예습", s1d:"수업 전 15분, 영상 AI 코치와 오늘 주제로 대화", s2:"② Zoom 수업", s2d:"원어민 선생님과 1:1 25분 · 시간 맞춰 자동 안내", s3:"③ 복습", s3d:"선생님 피드백 표현으로 AI와 5분 복습"},
    en: {login:"Log in", h1:"Every Sunday,<br><em>25 minutes</em> that make<br>you confident.",
      lead:"Prepare with a video AI coach before your Zoom class with a native teacher, then review today's expressions afterwards. Schedule, fees and feedback — all in one place.",
      stu:"Apply as a student", stuS:"Level test · pick your time", tea:"Apply as a teacher", teaS:"Share availability · interview",
      have:"Already have an ID?", loginArrow:"Log in →", b1h:"AI coach Luna", b2h:"Today's review",
      s1:"① Prep", s1d:"15 minutes with a video AI coach on today's topic", s2:"② Zoom class", s2d:"25-minute 1:1 with a native teacher · reminders on time", s3:"③ Review", s3d:"5-minute AI review using your teacher's feedback"}
  };
  const L = () => { try { return localStorage.getItem("eng-class-lang") === "en" ? "en" : "ko"; } catch(e) { return "ko"; } };
  function paint(){
    const box = document.getElementById("intro"); if (!box) return; const t = TX[L()];
    box.querySelectorAll("[data-it]").forEach(el => { const v = t[el.dataset.it]; if (v != null) el.innerHTML = v; });
    box.querySelectorAll("[data-inlang]").forEach(b => b.classList.toggle("on", b.dataset.inlang === L()));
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
