/* 🎄 12월 성탄 응원: 12월(한국 시간)에 로그인하면 "12월도 우리 힘내 봐요" + 산타 춤 영상 (계정별 하루 1번)
   언어: 한국어/English 선택(eng-class-lang) 따라감 · 시연: index.html?xmas=1 */
(function(){
  "use strict";
  const SRC = new URL("voice-coach/teachers/video/christmas-dance.mp4?v=1", document.currentScript.src).href;
  const POSTER = new URL("voice-coach/teachers/video/christmas-poster.jpg?v=1", document.currentScript.src).href;
  const demo = /[?&]xmas=1/.test(location.search);
  const kst = () => new Date(Date.now() + 9 * 3600e3);
  const en = () => { try { return localStorage.getItem("eng-class-lang") === "en"; } catch(e) { return false; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
  function show(name){
    if (document.getElementById("xmasGreet")) return;
    const E = en(), n = name ? esc(name) : "";
    const h = E ? "🎄 Let's keep going strong this December!" : "🎄 12월도 우리 힘내 봐요!";
    const p = E ? `It's the month of Christmas${n ? ", " + n : ""}. Wishing you joy and peace every day!`
                : `기쁜 성탄의 달이에요${n ? ", " + n + "님" : ""}. 매일 기쁨과 평안이 가득하길 바라요!`;
    const d = document.createElement("div"); d.id = "xmasGreet";
    d.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(10,30,20,.85);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center";
    d.innerHTML = `<div style="color:#fff;font:800 24px/1.3 system-ui,sans-serif">${h}</div>
      <div style="color:#ffe9b0;font:500 16px/1.5 system-ui,sans-serif;max-width:640px">${p}</div>
      <video playsinline autoplay poster="${POSTER}" src="${SRC}" style="max-width:min(96vw,860px);max-height:62vh;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.5)"></video>
      <button type="button" style="font:700 16px system-ui,sans-serif;padding:10px 24px;border:0;border-radius:999px;background:#c62828;color:#fff;cursor:pointer">${E ? "Let's go! 🎁" : "힘내 볼게요! 🎁"}</button>`;
    document.body.appendChild(d);
    const v = d.querySelector("video"), close = () => d.remove();
    d.querySelector("button").addEventListener("click", close);
    v.addEventListener("ended", () => setTimeout(close, 1500));
    const pl = v.play(); if (pl) pl.catch(() => { v.muted = true; v.controls = true; v.play().catch(() => {}); });
  }
  function check(){
    if (!demo && document.body.classList.contains("locked")) return;
    let who = null; try { who = (typeof auth !== "undefined" && auth && (auth.login || auth.owner)) || null; } catch(e) {}
    if (!who && !demo) return;
    if (!demo && kst().getUTCMonth() !== 11) return;
    const key = "xmas-greet-" + (who || "demo"), day = kst().toISOString().slice(0, 10);
    try { if (!demo && localStorage.getItem(key) === day) return; localStorage.setItem(key, day); } catch(e) {}
    let name = null; try { name = auth && (auth.name || auth.login); } catch(e) {}
    setTimeout(() => show(name), 600);
  }
  new MutationObserver(check).observe(document.body, {attributes: true, attributeFilter: ["class"]});
  window.addEventListener("load", () => setTimeout(check, 800));
})();
