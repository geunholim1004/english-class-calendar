/* Edward AI 교육 플랫폼 공통 모듈 (모든 코치 페이지에서 함께 사용)
   1) AI 서버 혼잡(500·502·503·504·529) 시 자동 재시도 — Gemini·Groq·OpenRouter
   2) 코치들을 하나의 교육 플랫폼으로 묶는 메뉴 (왼쪽 아래 🎓 단추)
   3) 인터넷 끊김·예상 못 한 오류를 화면에 알려 줌 (조용히 멈추지 않게) */
(function(){
  "use strict";
  if(window.__eduCommon) return; window.__eduCommon = true;

  /* ---------- 1) AI 요청 자동 재시도 ---------- */
  const AI_HOSTS = /^https:\/\/(generativelanguage\.googleapis\.com|api\.groq\.com|openrouter\.ai)\//;
  const RETRY = new Set([500, 502, 503, 504, 529]);
  const WAITS = [1200, 3000];                       // 최대 2번 더 시도
  const nativeFetch = window.fetch.bind(window);
  const sleep = (ms, signal) => new Promise((ok, no) => {
    const t = setTimeout(ok, ms);
    if(signal) signal.addEventListener("abort", () => { clearTimeout(t); no(new DOMException("Aborted", "AbortError")); }, {once:true});
  });
  window.fetch = async function(input, init){
    const url = typeof input === "string" ? input : (input && input.url) || "";
    const method = String((init && init.method) || (input && input.method) || "GET").toUpperCase();
    if(!AI_HOSTS.test(url) || method !== "POST" || typeof input !== "string") return nativeFetch(input, init);
    const signal = init && init.signal;
    for(let i = 0; ; i++){
      const res = await nativeFetch(input, init);
      if(!RETRY.has(res.status) || i >= WAITS.length) return res;
      if(signal && signal.aborted) return res;
      toast("AI 서버가 혼잡해요. 잠시 후 자동으로 다시 시도합니다… (" + (i + 1) + "/" + WAITS.length + ")");
      try{ await sleep(WAITS[i] + Math.random() * 400, signal); }catch(e){ return res; }
    }
  };

  /* ---------- 공통 알림 ---------- */
  let tEl = null, tTimer = 0;
  function toast(msg, ms){
    if(!document.body) return;
    if(!tEl){
      tEl = document.createElement("div");
      tEl.setAttribute("role", "status"); tEl.setAttribute("aria-live", "polite");
      tEl.style.cssText = "position:fixed;left:50%;bottom:calc(76px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(92vw,480px);background:#1f2937;color:#fff;padding:10px 14px;border-radius:12px;font:14px/1.4 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25);z-index:2147483000;opacity:0;transition:opacity .2s;pointer-events:none;text-align:center";
      document.body.appendChild(tEl);
    }
    tEl.textContent = msg; tEl.style.opacity = "1";
    clearTimeout(tTimer); tTimer = setTimeout(() => { tEl.style.opacity = "0"; }, ms || 3500);
  }
  window.eduToast = toast;

  /* ---------- 3) 연결 끊김·예상 못 한 오류 ---------- */
  window.addEventListener("offline", () => toast("인터넷 연결이 끊겼어요. 연결되면 다시 시도해 주세요.", 6000));
  window.addEventListener("online",  () => toast("인터넷이 다시 연결됐어요 ✅"));
  let lastErr = 0;
  window.addEventListener("unhandledrejection", e => {
    const r = e.reason || {}, name = r.name || "", msg = String(r.message || r);
    if(/AbortError|NotAllowedError|NotSupportedError/.test(name) || /play\(\)|interrupted/i.test(msg)) return;   // 음성 자동재생 등은 무시
    if(Date.now() - lastErr < 15000) return; lastErr = Date.now();
    toast(navigator.onLine === false ? "인터넷 연결을 확인해 주세요." : "일시적인 문제가 생겼어요. 잠시 후 다시 눌러 주세요.", 5000);
  });

  /* ---------- 2) 플랫폼 메뉴 ---------- */
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? me.replace(/edu-common\.js.*$/, "") : "./";
  const LINKS = [
    ["📅", "수업 달력·수업료", "index.html"],
    ["💬", "영어 코치 (채팅)", "coach.html"],
    ["🎙️", "AI 음성 영어 코치", "voice-coach/"],
    ["🔬", "DRAM 공부 코치", "dram-coach/"],
    ["🧬", "생물(Biology) 코치", "bio-coach/"],
    ["🆓", "생물 무료 체험", "bio-demo/"]
  ];
  function nav(){
    if(document.getElementById("eduNav")) return;
    const here = location.pathname.replace(/index\.html$/, "");
    const wrap = document.createElement("div"); wrap.id = "eduNav";
    wrap.innerHTML = '<style>#eduNav{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147482000;font:15px/1.3 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}'
      + '#eduNav>button{width:48px;height:48px;border-radius:50%;border:0;background:#4f46e5;color:#fff;font-size:22px;box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer}'
      + '#eduNav nav{display:none;position:absolute;left:0;bottom:58px;background:#fff;color:#111;border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.25);padding:8px;min-width:230px;max-height:70vh;overflow:auto}'
      + '#eduNav.open nav{display:block}#eduNav nav b{display:block;padding:6px 10px 8px;font-size:13px;color:#4f46e5}'
      + '#eduNav nav a{display:flex;gap:10px;align-items:center;padding:11px 10px;border-radius:10px;color:inherit;text-decoration:none}'
      + '#eduNav nav a:hover,#eduNav nav a:focus{background:#eef2ff}#eduNav nav a[aria-current]{background:#e0e7ff;font-weight:600}'
      + '@media print{#eduNav{display:none}}</style>'
      + '<button type="button" aria-expanded="false" aria-label="Edward AI 교육 메뉴 열기" title="다른 코치로 이동">🎓</button>'
      + '<nav aria-label="Edward AI 교육 플랫폼"><b>Edward AI 교육 · 모두를 위한 무료 코치</b></nav>';
    const list = wrap.querySelector("nav");
    LINKS.forEach(([ic, label, path]) => {
      const a = document.createElement("a"); a.href = ROOT + path;
      a.innerHTML = '<span aria-hidden="true">' + ic + '</span><span></span>'; a.lastChild.textContent = label;
      if(new URL(a.href).pathname.replace(/index\.html$/, "") === here) a.setAttribute("aria-current", "page");
      list.appendChild(a);
    });
    const btn = wrap.querySelector("button");
    const set = open => { wrap.classList.toggle("open", open); btn.setAttribute("aria-expanded", String(open)); };
    btn.addEventListener("click", e => { e.stopPropagation(); set(!wrap.classList.contains("open")); });
    document.addEventListener("click", e => { if(!wrap.contains(e.target)) set(false); });
    document.addEventListener("keydown", e => { if(e.key === "Escape") set(false); });
    document.body.appendChild(wrap);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", nav); else nav();
})();
