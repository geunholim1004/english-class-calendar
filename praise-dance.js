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
})();
