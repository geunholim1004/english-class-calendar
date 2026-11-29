/* ===================================================================
   Zoom 수업 시간 알림 (수업 달력 · AI 음성 코치 공통)
   - 수업 달력이 다음 수업 정보를 localStorage "eng-class-zoom-next" 에 적어 둠
       {start(ms), dur(분), url, key, teacher}
   - 5분 전: 맨 위 주황 띠 + 카운트다운 + "지금 Zoom 들어가기"   → 이벤트 "zoom-alert:soon"
   - 수업 시간(또는 16:55 이후 선생님이 먼저 입장): 화면 전체 안내   → 이벤트 "zoom-alert:stop"
       "선생님이 기다리고 있어요" + 큰 단추, 10초 안에 안 누르면 같은 탭에서 Zoom 으로 이동
       "1분만 더" = 1분 뒤 한 번 더 (한 번만)
   - 이동 직전 이벤트 "zoom-alert:join" (달력은 입장 기록을 남김)
   =================================================================== */
(function(){
  const KEY = "eng-class-zoom-next", DONE = "eng-class-zoom-alert-done";
  const ko = () => { try { return (document.documentElement.lang || localStorage.getItem("eng-class-lang") || "ko") !== "en"; } catch(e) { return true; } };
  const T = (a, b) => ko() ? a : b;
  let info = null, phase = "", tick = null, autoT = null, snoozeUntil = 0, snoozed = false, liveAt = 0, teacherIn = null;
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch(e) { return null; } };
  const doneFor = k => { try { return localStorage.getItem(DONE) === k; } catch(e) { return false; } };
  const markDone = k => { try { localStorage.setItem(DONE, k); } catch(e) {} };
  const hm = ms => { const d = new Date(ms + 9 * 3600e3); return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
  const mmss = s => String(Math.floor(Math.max(0, s) / 60)).padStart(2, "0") + ":" + String(Math.max(0, s) % 60).padStart(2, "0");

  const css = `
.zab{position:fixed;left:0;right:0;top:0;z-index:9998;background:linear-gradient(90deg,#b4541a,#d97a2b);color:#fff;padding:10px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font:14px/1.4 "Noto Sans KR",system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.3)}
.zab b{font-size:15px}.zab .cd{font:800 16px ui-monospace,Menlo,monospace;background:rgba(0,0,0,.2);border-radius:8px;padding:2px 8px}
.zab button{margin-left:auto;border:0;background:#fff;color:#8a3d0e;border-radius:10px;padding:8px 12px;font-weight:800;cursor:pointer;font-size:13.5px}
body.zabon{padding-top:52px}
.zao{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(4,10,20,.82);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);padding:18px;font-family:"Noto Sans KR",system-ui,sans-serif;animation:zafi .3s ease}
@keyframes zafi{from{opacity:0}to{opacity:1}}
.zao .bx{background:linear-gradient(160deg,#123a8a,#1c5fc4 55%,#2f80ed);border-radius:26px;max-width:520px;width:100%;padding:26px 22px 22px;text-align:center;color:#fff;box-shadow:0 30px 80px rgba(0,0,0,.5)}
.zao .pu{width:92px;height:92px;border-radius:50%;margin:0 auto 12px;background:#fff;display:grid;place-items:center;font-size:42px;position:relative}
.zao .pu::after{content:"";position:absolute;inset:-8px;border-radius:50%;border:3px solid rgba(255,255,255,.6);animation:zapl 1.4s ease-out infinite}
@keyframes zapl{from{transform:scale(.9);opacity:1}to{transform:scale(1.35);opacity:0}}
.zao h2{margin:6px 0 4px;font-size:24px;color:#fff}.zao p{margin:0;opacity:.92;font-size:14.5px;line-height:1.55}
.zao .who{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.16);border-radius:999px;padding:6px 12px;margin:12px 0 6px;font-size:13.5px}
.zao .who i{width:9px;height:9px;border-radius:50%;background:#3ddc84;box-shadow:0 0 0 3px rgba(61,220,132,.3)}.zao .who.wait i{background:#ffd166;box-shadow:0 0 0 3px rgba(255,209,102,.3)}
.zao .go{display:block;width:100%;margin-top:16px;border:0;border-radius:16px;background:#fff;color:#123a8a;font-size:19px;font-weight:900;padding:16px;cursor:pointer;position:relative;overflow:hidden}
.zao .go .fl{position:absolute;left:0;top:0;bottom:0;background:rgba(47,128,237,.2);width:0;transition:width 10s linear}
.zao .go span{position:relative}.zao .au{margin-top:10px;font-size:13.5px}.zao .au b{font:800 18px ui-monospace,Menlo,monospace}
.zao .lt{margin-top:10px;background:none;border:1px solid rgba(255,255,255,.5);color:#fff;border-radius:12px;padding:9px 14px;font-size:13.5px;cursor:pointer}
.zao .sv{margin-top:12px;font-size:12.5px;opacity:.85}`;
  function style(){ if (document.getElementById("zaCss")) return; const s = document.createElement("style"); s.id = "zaCss"; s.textContent = css; document.head.appendChild(s); }

  async function fetchLive(){
    if (!info || Date.now() - liveAt < 15e3) return; liveAt = Date.now();
    try {
      const a = JSON.parse(localStorage.getItem("eng-class-gh-auth") || "null"); if (!a || !a.token || !a.owner) return;
      const r = await fetch(`https://api.github.com/repos/${a.owner}/english-class-share/contents/live.json?t=${Date.now()}`, {headers: {Accept: "application/vnd.github+json", Authorization: "Bearer " + a.token}, cache: "no-store"});
      if (!r.ok) return; const j = await r.json(), d = JSON.parse(decodeURIComponent(escape(atob(j.content.replace(/\s/g, "")))));
      teacherIn = d && d.key === info.key ? Object.values(d.in || {}).find(v => v && v.role === "sub") || null : null;
    } catch(e) {}
  }

  function bar(sec){
    let b = document.getElementById("zaBar");
    if (!b){ style(); b = document.createElement("div"); b.id = "zaBar"; b.className = "zab"; document.body.appendChild(b); document.body.classList.add("zabon");
      b.innerHTML = `⏰ <b>${T(`5분 뒤 Zoom 수업 (${hm(info.start)})`, `Zoom class in 5 min (${hm(info.start)})`)}</b> <span>${T("· 예습을 마무리하세요", "· please wrap up")}</span> <span class="cd" id="zaCd"></span><button type="button" id="zaNow">${T("지금 Zoom 들어가기", "Join Zoom now")}</button>`;
      b.querySelector("#zaNow").onclick = () => go(); }
    b.querySelector("#zaCd").textContent = mmss(sec);
  }
  function unbar(){ const b = document.getElementById("zaBar"); if (b){ b.remove(); document.body.classList.remove("zabon"); } }

  function overlay(){
    if (document.getElementById("zaOv")) return; style(); unbar();
    window.dispatchEvent(new CustomEvent("zoom-alert:stop"));
    const w = teacherIn, o = document.createElement("div"); o.id = "zaOv"; o.className = "zao"; o.setAttribute("role", "alertdialog");
    o.innerHTML = `<div class="bx"><div class="pu">🎥</div><h2>${T("Zoom 수업 시간이에요!", "It's Zoom class time!")}</h2>
      <div class="who ${w ? "" : "wait"}"><i></i>${w ? T(`${esc(info.teacher || w.name || "선생님")} 선생님이 기다리고 있어요${w.at ? " · " + esc(String(w.at).slice(11, 16)) + " 입장" : ""}`, `${esc(info.teacher || w.name || "Your teacher")} is waiting for you`) : T("곧 선생님이 들어와요 · 먼저 들어가 기다려요", "Your teacher is joining · go in and wait")}</div>
      <p>${T("AI 예습은 여기서 멈추고 저장했어요. 이제 진짜 수업으로 가요!", "AI practice is paused and saved. Time for the real class!")}</p>
      <button type="button" class="go" id="zaGo"><span class="fl" id="zaFl"></span><span>🎥 ${T("Zoom 수업 들어가기", "Join Zoom class")}</span></button>
      <div class="au"><b id="zaSec">10</b>${T("초 뒤 자동으로 Zoom에 들어가요", " s — joining Zoom automatically")}</div>
      ${snoozed ? "" : `<button type="button" class="lt" id="zaLater">${T("1분만 더 (1분 뒤 다시 알림)", "1 more minute")}</button>`}
      <div class="sv">✓ ${T("예습 기록이 저장됐어요 · 수업 후 복습에 쓰여요", "Practice saved · used for review after class")}</div></div>`;
    document.body.appendChild(o);
    o.querySelector("#zaGo").onclick = () => go();
    const lt = o.querySelector("#zaLater"); if (lt) lt.onclick = () => { snoozed = true; snoozeUntil = Date.now() + 60e3; clearInterval(autoT); o.remove(); phase = "snooze"; };
    requestAnimationFrame(() => { const f = o.querySelector("#zaFl"); if (f) f.style.width = "100%"; });
    let left = 10; clearInterval(autoT);
    autoT = setInterval(() => { left--; const s = document.getElementById("zaSec"); if (s) s.textContent = Math.max(0, left); if (left <= 0){ clearInterval(autoT); go(); } }, 1000);
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function go(){
    clearInterval(autoT); clearInterval(tick); if (!info || !info.url) return;
    markDone(info.key); window.dispatchEvent(new CustomEvent("zoom-alert:join", {detail: info}));
    const ov = document.getElementById("zaOv"); if (ov){ const h = ov.querySelector("h2"); if (h) h.textContent = T("Zoom으로 이동 중…", "Opening Zoom…"); }
    setTimeout(() => { location.href = info.url; }, 700);
  }

  async function check(){
    info = read(); const now = Date.now();
    if (!info || !info.url || !info.start || doneFor(info.key)) { unbar(); return; }
    const st = info.start, end = st + (info.dur || 25) * 60e3;
    if (now > end - 5 * 60e3 || now < st - 10 * 60e3) { unbar(); return; }            // 끝나기 5분 전 이후·10분 넘게 남음 → 아무것도 안 함
    if (now >= st - 5 * 60e3) await fetchLive();
    if (now >= st || (now >= st - 5 * 60e3 && teacherIn)){                               // 수업 시간 또는 선생님이 먼저 입장
      if (phase === "snooze" && now < snoozeUntil) return;
      if (phase !== "over"){ phase = "over"; liveAt = 0; await fetchLive(); overlay(); }
      return;
    }
    if (now >= st - 5 * 60e3){
      if (phase !== "soon"){ phase = "soon"; window.dispatchEvent(new CustomEvent("zoom-alert:soon", {detail: info})); }
      bar(Math.round((st - now) / 1000));
    }
  }
  function start(){ clearInterval(tick); tick = setInterval(check, 1000); check(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.ZoomAlert = { check, test: (sec) => { try { const i = read() || {}; i.start = Date.now() + (sec || 0) * 1000; i.dur = i.dur || 25; i.url = i.url || "https://zoom.us/"; i.key = "test-" + Date.now(); localStorage.setItem(KEY, JSON.stringify(i)); phase = ""; snoozed = false; check(); } catch(e) {} } };
})();
