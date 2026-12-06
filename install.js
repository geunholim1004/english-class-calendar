(function () {
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var kakao = /KAKAOTALK/i.test(ua);
  var btn = document.getElementById('installBtn');
  var done = document.getElementById('doneMsg');

  function setLang(l) {
    document.body.classList.toggle('en', l === 'en');
    document.documentElement.lang = l;
    document.querySelectorAll('[data-setlang]').forEach(function (b) { b.classList.toggle('on', b.dataset.setlang === l); });
    try { localStorage.setItem('eec-install-lang', l); } catch (e) {}
  }
  document.querySelectorAll('[data-setlang]').forEach(function (b) { b.onclick = function () { setLang(b.dataset.setlang); }; });
  var saved = null; try { saved = localStorage.getItem('eec-install-lang') || localStorage.getItem('eng-class-lang'); } catch (e) {}
  setLang(saved || (/^ko/i.test(navigator.language) ? 'ko' : 'en'));

  var mine = document.getElementById(ios ? 'c-ios' : android ? 'c-android' : 'c-pc');
  mine.classList.add('hi'); mine.querySelector('[data-mine]').hidden = false;
  mine.parentNode.insertBefore(mine, mine.parentNode.firstChild);

  if (kakao) {
    document.getElementById('kakaoMsg').style.display = 'block';
    var url = location.href.split('#')[0];
    var out = android ? 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'
                      : 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
    document.getElementById('openOut').href = out; document.getElementById('openOut2').href = out;
  }

  function refresh() {
    if (window.EEC_PWA && EEC_PWA.standalone()) { done.hidden = false; btn.hidden = true; return; }
    btn.hidden = false;
  }
  btn.onclick = function () {
    var p = EEC_PWA.prompt;
    if (!p) { mine.scrollIntoView({ behavior: 'smooth', block: 'center' }); mine.animate([{ boxShadow: '0 0 0 6px #c2622d' }, { boxShadow: '0 0 0 0 #c2622d' }], 1400); return; }
    p.prompt();
    p.userChoice.then(function (c) { if (c.outcome === 'accepted') { EEC_PWA.prompt = null; done.hidden = false; btn.hidden = true; } });
  };
  document.addEventListener('eec-installable', refresh);
  document.addEventListener('eec-installed', function () { done.hidden = false; btn.hidden = true; });
  refresh();
})();
