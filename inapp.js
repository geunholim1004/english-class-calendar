/* 카카오톡·네이버·인스타 등 앱 안 브라우저에서 열리면 위쪽에 "크롬으로 열기" 안내
   - 앱 안 브라우저는 크롬과 저장 공간이 달라 로그인·AI 키가 없고, 휴대폰 음성(TTS)·마이크가 잘 안 됨 */
(function(){
  var ua = navigator.userAgent || "";
  try{ if(window.top !== window.self) return; }catch(e){ return; }
  if(!/KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(ua) && !/; wv\)/.test(ua)) return;
  try{ if(sessionStorage.getItem("inapp-hide")) return; }catch(e){}
  var url = location.href, kakao = /KAKAOTALK/i.test(ua), android = /Android/i.test(ua);
  var href = kakao ? "kakaotalk://web/openExternal?url=" + encodeURIComponent(url)
    : android ? "intent://" + url.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;end" : url;
  function show(){
    var b = document.createElement("div");
    b.setAttribute("role", "alert");
    b.style.cssText = "position:sticky;top:0;z-index:9999;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px;background:#ff7a59;color:#1a0c06;font:500 14px/1.4 'Noto Sans KR',system-ui,sans-serif";
    var t = document.createElement("span"); t.style.flex = "1 1 200px";
    t.textContent = (kakao ? "카카오톡 안에서 열렸어요. " : "앱 안 브라우저에서 열렸어요. ") + "여기서는 로그인·AI 키·음성이 안 될 수 있어요. 크롬으로 열어 주세요.";
    var a = document.createElement("a"); a.href = href; a.textContent = "크롬으로 열기";
    a.style.cssText = "background:#071a17;color:#fff;border-radius:999px;padding:8px 14px;text-decoration:none;font-weight:700;min-height:36px";
    var x = document.createElement("button"); x.type = "button"; x.textContent = "닫기"; x.setAttribute("aria-label", "안내 닫기");
    x.style.cssText = "background:none;border:0;color:#1a0c06;font:500 13px 'Noto Sans KR';min-height:36px;cursor:pointer";
    x.onclick = function(){ b.remove(); try{ sessionStorage.setItem("inapp-hide", "1"); }catch(e){} };
    b.appendChild(t); b.appendChild(a); b.appendChild(x);
    document.body.insertBefore(b, document.body.firstChild);
  }
  if(document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
