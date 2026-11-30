/* 카카오톡·네이버·인스타그램 같은 앱 안의 브라우저는 기기 음성(speechSynthesis)이 소리를 내지 않아요.
   카카오톡이면 바로 기본 브라우저(크롬·삼성 인터넷)로 다시 열고, 다른 앱이면 안내 배너를 띄워요. */
(function(){
  var ua = navigator.userAgent || "", url = location.href;
  var isKakao = /KAKAOTALK/i.test(ua);
  var isInApp = isKakao || /NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp|; wv\)/i.test(ua);
  var isAndroid = /Android/i.test(ua), isIOS = /iPhone|iPad|iPod/i.test(ua);
  var KEY = "bio-inapp-tried";

  if(isKakao){
    var tried = false; try{ tried = sessionStorage.getItem(KEY) === "1"; sessionStorage.setItem(KEY, "1"); }catch(e){}
    if(!tried){ location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(url); }
  }

  function banner(msg, btnText, href){
    if(document.getElementById("inappBan")) return;
    var d = document.createElement("div");
    d.id = "inappBan";
    d.setAttribute("role", "alert");
    d.style.cssText = "position:fixed;left:10px;right:10px;top:10px;z-index:9999;background:#fff4d6;color:#3a2a00;border:2px solid #f0b400;border-radius:14px;padding:14px 14px 12px;font:15px/1.5 'Noto Sans KR',sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)";
    var p = document.createElement("div"); p.textContent = msg; d.appendChild(p);
    var row = document.createElement("div"); row.style.cssText = "display:flex;gap:8px;margin-top:10px;flex-wrap:wrap";
    if(href){
      var a = document.createElement("a"); a.href = href; a.textContent = btnText;
      a.style.cssText = "background:#f0b400;color:#000;font-weight:700;padding:9px 14px;border-radius:10px;text-decoration:none";
      row.appendChild(a);
    }
    var c = document.createElement("button"); c.type = "button"; c.textContent = "주소 복사";
    c.style.cssText = "background:#fff;border:1px solid #c9a300;padding:9px 14px;border-radius:10px;font-weight:700";
    c.onclick = function(){ try{ navigator.clipboard.writeText(url).then(function(){ c.textContent = "복사됐어요 ✓"; }); }catch(e){ prompt("이 주소를 복사해 크롬에 붙여 넣으세요", url); } };
    row.appendChild(c);
    var x = document.createElement("button"); x.type = "button"; x.textContent = "닫기";
    x.style.cssText = "background:none;border:none;padding:9px 6px;color:#6b5500;margin-left:auto";
    x.onclick = function(){ d.remove(); };
    row.appendChild(x);
    d.appendChild(row);
    (document.body || document.documentElement).appendChild(d);
  }

  function extHref(){
    if(isKakao) return "kakaotalk://web/openExternal?url=" + encodeURIComponent(url);
    if(isAndroid) return "intent://" + url.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(url) + ";end";
    return "";
  }

  function check(){
    if(isInApp){
      banner(isIOS
        ? "🔇 앱 안의 브라우저에서는 선생님 목소리가 안 나와요. 오른쪽 아래(또는 위) ⋯ 메뉴 → 'Safari로 열기'를 눌러 주세요."
        : "🔇 앱 안의 브라우저에서는 선생님 목소리가 안 나와요. 아래 버튼을 눌러 크롬(또는 삼성 인터넷)에서 열어 주세요.",
        "크롬에서 열기", extHref());
      return;
    }
    var ss = window.speechSynthesis;
    if(!ss){ banner("🔇 이 브라우저는 음성 읽기를 지원하지 않아요. 크롬·삼성 인터넷·사파리에서 열어 주세요.", "크롬에서 열기", isAndroid ? extHref() : ""); return; }
    setTimeout(function(){
      var v = ss.getVoices() || [];
      if(!v.length) banner("🔇 이 기기에서 읽어 줄 음성을 찾지 못했어요. 소리가 안 나면 크롬에서 열거나, 휴대폰 설정 → 텍스트 음성 변환(TTS)에서 Google 엔진과 한국어 음성을 받아 주세요.", "크롬에서 열기", isAndroid ? extHref() : "");
    }, 3500);
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", check); else check();
})();
