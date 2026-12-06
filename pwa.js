/* 앱 설치(PWA) — 서비스 워커 등록 + 새 버전 자동 반영 + 설치 단추 */
(function () {
  var base = (document.currentScript && document.currentScript.src || '').replace(/pwa\.js.*$/, '');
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
    }
  };
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    window.EEC_PWA.prompt = e;
    document.dispatchEvent(new Event('eec-installable'));
  });
  window.addEventListener('appinstalled', function () {
    window.EEC_PWA.prompt = null;
    document.dispatchEvent(new Event('eec-installed'));
  });
})();
