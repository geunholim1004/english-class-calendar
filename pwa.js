/* 앱 설치(PWA) — 서비스 워커 등록 + 새 버전 자동 반영 + 설치 단추 */
(function () {
  var base = (document.currentScript && document.currentScript.src || '').replace(/pwa\.js.*$/, '');
  // 선생님 링크(?intro=teacher)로 들어오면 그 화면으로 열리는 앱을 설치
  var teacher = false;
  try {
    var q = new URLSearchParams(location.search).get('intro');
    teacher = q === 'teacher' || (q !== 'normal' && localStorage.getItem('eec-intro') === 'teacher');
  } catch (e) {}
  if (teacher) {
    var ml = document.querySelector('link[rel="manifest"]');
    if (ml) ml.href = base + 'manifest-teacher.webmanifest';
  }
  if ('serviceWorker' in navigator && base) {
    navigator.serviceWorker.register(base + 'sw.js', { scope: base }).then(function (reg) {
      // 앱을 다시 열거나 화면으로 돌아올 때마다 새 버전 확인
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') reg.update();
      });
    }).catch(function () {});
  }
  window.EEC_PWA = {
    prompt: null,
    standalone: function () {
      return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    },
    // 이미 설치됐는지: 앱으로 연 적 있음/설치 기록(같은 기기 저장소) 또는 Chrome 의 설치된 앱 확인
    installed: function () {
      var flag = false; try { flag = !!localStorage.getItem('eec-installed'); } catch (e) {}
      if (!navigator.getInstalledRelatedApps) return Promise.resolve(flag);
      // 안드로이드 Chrome: 실제 설치 여부를 물어봄 (지웠으면 false)
      return navigator.getInstalledRelatedApps().then(function (a) {
        var yes = a.length > 0; try { if (!yes) localStorage.removeItem('eec-installed'); } catch (e) {} return yes;
      }).catch(function () { return flag; });
    }
  };
  try { if (window.EEC_PWA.standalone()) localStorage.setItem('eec-installed', '1'); } catch (e) {}
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    window.EEC_PWA.prompt = e;
    document.dispatchEvent(new Event('eec-installable'));
  });
  window.addEventListener('appinstalled', function () {
    window.EEC_PWA.prompt = null;
    try { localStorage.setItem('eec-installed', '1'); } catch (e) {}
    document.dispatchEvent(new Event('eec-installed'));
  });

  // 첫 화면(로그인 전)에 '앱 설치' 안내 띠
  function banner() {
    if (!document.getElementById('intro') || window.EEC_PWA.standalone()) return;
    try { if (sessionStorage.getItem('eec-banner-x') || localStorage.getItem('eec-installed')) return; } catch (e) {}
    var en = teacher; try { en = en || localStorage.getItem('eng-class-lang') === 'en'; } catch (e) {}
    var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var d = document.createElement('div');
    d.id = 'eecBanner';
    d.setAttribute('style', 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e3d9c6;border-radius:18px;padding:10px 12px;box-shadow:0 14px 34px rgba(60,40,10,.22);font:14px "Noto Sans KR",system-ui,sans-serif;color:#1f2a26;max-width:calc(100% - 24px);width:440px');
    d.innerHTML = '<img src="' + base + 'icons/icon-192.png?v=3" alt="" style="width:46px;height:46px;border-radius:12px"><div style="flex:1;line-height:1.35"><b style="display:block">' +
      (en ? 'Edward English app' : 'Edward English 앱') + '</b><span style="font-size:12.5px;color:#6b746f">' +
      (ios ? (en ? 'Safari: Share ⬆︎ → Add to Home Screen' : 'Safari 공유 ⬆︎ → 홈 화면에 추가') : (en ? 'Home screen · auto-updates' : '홈 화면 · 자동 업데이트')) +
      '</span></div><button type="button" data-a="go" style="border:0;background:#1f6e5c;color:#fff;border-radius:999px;padding:9px 14px;font-weight:700;cursor:pointer;min-height:0">' +
      (en ? 'Install' : '설치') + '</button><button type="button" data-a="x" aria-label="close" style="border:0;background:none;color:#8a918d;font-size:20px;cursor:pointer;padding:0 4px;min-height:0">×</button>';
    d.onclick = function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'x') { d.remove(); try { sessionStorage.setItem('eec-banner-x', '1'); } catch (er) {} return; }
      var p = window.EEC_PWA.prompt;
      if (p) { p.prompt(); p.userChoice.then(function (c) { if (c.outcome === 'accepted') d.remove(); }); }
      else location.href = base + 'install.html' + (teacher ? '?intro=teacher' : '');
    };
    document.body.appendChild(d);
    var hide = function () { if (!document.body.classList.contains('locked')) d.remove(); };
    new MutationObserver(hide).observe(document.body, { attributes: true, attributeFilter: ['class'] }); hide();
  }
  document.addEventListener('eec-installed', function () { var d = document.getElementById('eecBanner'); if (d) d.remove(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner); else banner();
  // 설치한 앱을 처음 열면 '설치 완료' 알림 (아이폰은 설치 완료를 웹이 알 수 없어서 첫 실행 때 알려 줌)
  function firstRun() {
    if (!window.EEC_PWA.standalone()) return;
    try { if (localStorage.getItem('eec-first-run')) return; localStorage.setItem('eec-first-run', '1'); } catch (e) { return; }
    var en = teacher; try { en = en || localStorage.getItem('eng-class-lang') === 'en'; } catch (e) {}
    var t = document.createElement('div');
    t.setAttribute('style', 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:9999;background:#1f6e5c;color:#fff;border-radius:16px;padding:12px 18px;font:700 15px "Noto Sans KR",system-ui,sans-serif;box-shadow:0 14px 30px rgba(0,0,0,.25);max-width:calc(100% - 24px);text-align:center');
    t.textContent = en ? '✅ App installed! Log in to get started.' : '✅ 앱 설치 완료! 로그인하고 시작하세요.';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', firstRun); else firstRun();
})();
