/* 🎉 칭찬춤: Sophie 선생님 수업에서 퀴즈 70점 이상이면 Sophie 춤 영상을 보여 줌 (bio-coach · dram-coach 공용) · 음성 코치 글쓰기 훈련 3개 이상 시도해도 */
(function(){
  const SRC = new URL("voice-coach/teachers/video/sophie-dance.mp4?v=1", document.currentScript.src).href;
  window.praiseDance = function(pts, teacher, title){
    if(teacher !== "sophie" || !(pts >= 70)) return;
    const old = document.getElementById("praiseDance"); if(old) old.remove();
    const d = document.createElement("div"); d.id = "praiseDance";
    d.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px";
    d.innerHTML = `<div style="color:#fff;font:700 22px/1.3 system-ui,sans-serif;text-align:center">🎉 ${title || pts + "점!"} Sophie 선생님의 칭찬춤 💃</div>
      <video playsinline autoplay src="${SRC}" style="max-width:min(96vw,900px);max-height:72vh;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.5)"></video>
      <button type="button" style="font:600 16px system-ui,sans-serif;padding:10px 22px;border:0;border-radius:999px;background:#fff;color:#222;cursor:pointer">닫기 ✕</button>`;
    document.body.appendChild(d);
    const v = d.querySelector("video"), close = () => d.remove();
    d.querySelector("button").addEventListener("click", close);
    v.addEventListener("ended", () => setTimeout(close, 800));
    const p = v.play(); if(p) p.catch(() => { v.muted = true; v.play().catch(() => {}); });
  };
  /* 글쓰기 훈련: Sophie 선생님일 때 오늘 채점받은 수를 세어 3개째에 칭찬춤 (새로고침해도 이어서 셈) */
  window.praiseWriting = function(lang, teacher){
    if(!teacher){ try{ teacher = JSON.parse(localStorage.getItem("eec_teacher")); }catch(e){} }   // 따로 연 글쓰기 화면: 음성 코치에서 고른 선생님
    if(teacher !== "sophie") return;
    const day = new Date().toDateString(); let c = {};
    try{ c = JSON.parse(localStorage.getItem("praise-writing") || "{}"); }catch(e){}
    const n = (c.day === day ? c.n : 0) + 1;
    try{ localStorage.setItem("praise-writing", JSON.stringify({day, n})); }catch(e){}
    if(n === 3) setTimeout(() => window.praiseDance(100, "sophie", lang === "en" ? "3 writing drills!" : "글쓰기 3개 도전!"), 2500);
  };
})();
