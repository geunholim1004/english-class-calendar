/* 앱 안 브라우저(카카오톡·네이버·인스타 등) 대응 — 안내는 꼭 필요할 때만
   - AI 키는 공유 키로, 목소리는 구글 목소리(WebAudio)로, 안 되면 자막 모드로 알아서 맞추므로 평소엔 아무것도 띄우지 않음
   - 이 브라우저에 로그인이 안 되어 있을 때만 "로그인하거나 크롬으로 열기" 안내 */
(function(){
  var ua = navigator.userAgent || "";
  try{ if(window.top !== window.self) return; }catch(e){ return; }
  if(!/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(ua) && !/; wv\)/.test(ua)) return;
  var logged = false; try{ var a = JSON.parse(localStorage.getItem("eng-class-gh-auth") || "null"); logged = !!(a && a.token); }catch(e){}
  if(logged) return;
  try{ if(sessionStorage.getItem("inapp-hide")) return; }catch(e){}
  var url = location.href, kakao = /KAKAOTALK/i.test(ua), android = /Android/i.test(ua);
  var href = kakao ? "kakaotalk://web/openExternal?url=" + encodeURIComponent(url)
    : android ? "intent://" + url.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;end" : url;
  var app = kakao ? "카카오톡" : /NAVER/i.test(ua) ? "네이버 앱" : "앱";
  function show(){
    var b = document.createElement("div"); b.setAttribute("role", "status");
    b.style.cssText = "position:sticky;top:0;z-index:9999;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#fff3c4;color:#3a2a00;font:500 14px/1.4 'Noto Sans KR',system-ui,sans-serif";
    var t = document.createElement("span"); t.style.flex = "1 1 200px";
    t.textContent = app + " 안 브라우저에는 아직 로그인이 안 되어 있어요. 여기서 로그인하거나, 로그인해 둔 크롬으로 열어 주세요.";
    var a = document.createElement("a"); a.href = href; a.textContent = "크롬으로 열기";
    a.style.cssText = "background:#071a17;color:#fff;border-radius:999px;padding:8px 14px;text-decoration:none;font-weight:700";
    var x = document.createElement("button"); x.type = "button"; x.textContent = "닫기";
    x.style.cssText = "background:none;border:0;color:#3a2a00;font:500 13px 'Noto Sans KR';min-height:36px;cursor:pointer";
    x.onclick = function(){ b.remove(); try{ sessionStorage.setItem("inapp-hide", "1"); }catch(e){} };
    b.appendChild(t); b.appendChild(a); b.appendChild(x); document.body.insertBefore(b, document.body.firstChild);
  }
  if(document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
