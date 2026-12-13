(function () {
  var ua = navigator.userAgent;
  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var kakao = /KAKAOTALK/i.test(ua);
  var tea = new URLSearchParams(location.search).get('intro') === 'teacher';
  if (tea) {
    document.body.classList.add('tea');
    document.title = "Teacher Daniel Yulin · Install your Teacher's room";
    document.getElementById('eye').textContent = "Teacher's room · @t.danel";
    document.getElementById('h1').innerHTML = 'Welcome, <em>Teacher Daniel Yulin</em>.';
    document.getElementById('lead').textContent = "Install your Teacher's room as an app. One tap on the icon opens this week's class, Zoom and feedback. It updates itself whenever we ship something new.";
    var web = 'index.html?intro=teacher&web=1';
    document.getElementById('backLink').href = web;
    var sk = document.getElementById('skipLink'); sk.href = web; sk.textContent = 'Not now, continue in the browser →'; sk.hidden = false;
    try { localStorage.setItem('eec-install-lang', 'en'); localStorage.setItem('eec-intro', 'teacher'); } catch (e) {}
    // 선생님 설치 화면: 'Coach' 이름을 빼고 Edward English 로만
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (/English Coach/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/English Coach/g, 'English');
    document.querySelectorAll('.logo i').forEach(function (i) { var nx = i.nextSibling; if (nx && nx.nodeType === 3) nx.nodeValue = nx.nodeValue.replace(/\s*Coach/, ''); });
  }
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
  setLang(tea ? 'en' : saved || (/^ko/i.test(navigator.language) ? 'ko' : 'en'));

  var mine = document.getElementById(ios ? 'c-ios' : android ? 'c-android' : 'c-pc');
  mine.classList.add('hi'); mine.querySelector('[data-mine]').hidden = false;
  mine.parentNode.insertBefore(mine, mine.parentNode.firstChild);

  var home = tea ? 'index.html?intro=teacher&web=1' : 'index.html';
  var appUrl = tea ? 'index.html?intro=teacher&app=1' : 'index.html?app=1';
  function T(ko, en) { return document.body.classList.contains('en') ? en : ko; }

  // 카톡 안에서 열면 설치가 안 되므로 바로 Chrome(안드로이드) / Safari(아이폰)로 넘김
  if (kakao) {
    document.getElementById('kakaoMsg').style.display = 'block';
    var url = location.href.split('#')[0];
    var out = android ? 'intent://' + url.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end'
                      : 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url);
    document.getElementById('openOut').href = out; document.getElementById('openOut2').href = out;
    var tried = false; try { tried = sessionStorage.getItem('eec-kakao-out'); sessionStorage.setItem('eec-kakao-out', '1'); } catch (e) {}
    if (!tried) setTimeout(function () { location.href = out; }, 300);
  }

  // 화면 가운데 설치 창 (자동으로 뜸 → 설치 → 완료 알림 → 로그인 화면으로 이동)
  var sh = document.createElement('div');
  sh.id = 'sheet';
  sh.setAttribute('style', 'position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;background:rgba(15,25,22,.55);padding:18px');
  document.body.appendChild(sh);
  var BTN = 'border:0;border-radius:999px;padding:13px 22px;font:inherit;font-weight:700;font-size:16px;cursor:pointer;';
  function sheet(kind) {
    var ic = '<img src="icons/icon-192.png?v=3" alt="" style="width:84px;height:84px;border-radius:20px;box-shadow:0 10px 24px rgba(0,0,0,.2)">';
    var h = '';
    if (kind === 'ask') h = ic + '<h2 style="margin:16px 0 6px;font:600 26px Georgia,serif">' + T('Edward English 앱 설치', 'Install Edward English') + '</h2>' +
      '<p style="margin:0 0 20px;color:#4c5a55">' + T('설치를 누르면 홈 화면에 아이콘이 생겨요.', 'Tap Install to add the icon to your home screen.') + '</p>' +
      '<button data-s="install" style="' + BTN + 'background:#1f6e5c;color:#fff;width:100%">📲 ' + T('설치', 'Install') + '</button>' +
      '<button data-s="later" style="' + BTN + 'background:none;color:#6b746f;margin-top:6px">' + T('나중에', 'Not now') + '</button>';
    if (kind === 'ios') h = ic + '<h2 style="margin:16px 0 6px;font:600 24px Georgia,serif">' + T('홈 화면에 추가하기', 'Add to Home Screen') + '</h2>' +
      '<ol style="text-align:left;margin:6px 0 18px;padding-left:22px;color:#1f2a26;line-height:1.9">' +
      '<li>' + T('아래쪽 <b>공유 ⬆︎</b> 누르기', 'Tap <b>Share ⬆︎</b> below') + '</li><li>' + T('<b>홈 화면에 추가</b> 누르기', 'Tap <b>Add to Home Screen</b>') + '</li><li>' + T('오른쪽 위 <b>추가</b> 누르기', 'Tap <b>Add</b>') + '</li></ol>' +
      '<button data-s="later" style="' + BTN + 'background:#1f6e5c;color:#fff;width:100%">' + T('알겠어요', 'Got it') + '</button>' +
      '<div style="font-size:30px;margin-top:10px;animation:eecb 1s infinite alternate">⬇︎</div>';
    if (kind === 'android') h = ic + '<h2 style="margin:16px 0 6px;font:600 24px Georgia,serif">' + T('홈 화면에 아이콘 만들기', 'Add the icon') + '</h2>' +
      '<ol style="text-align:left;margin:6px 0 18px;padding-left:22px;color:#1f2a26;line-height:1.9">' +
      '<li>' + T('오른쪽 위 <b>⋮</b> 누르기', 'Tap <b>⋮</b> (top right)') + '</li><li>' + T('<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>', '<b>Install app</b> or <b>Add to Home screen</b>') + '</li><li>' + T('<b>설치</b> 누르기', 'Tap <b>Install</b>') + '</li></ol>' +
      '<p style="font-size:13px;color:#6b746f;margin:0 0 14px">' + T('삼성 인터넷이면 아래 메뉴 ≡ → <b>현재 페이지 추가 → 홈 화면</b>', 'Samsung Internet: menu ≡ → <b>Add page to → Home screen</b>') + '</p>' +
      '<button data-s="later" style="' + BTN + 'background:#1f6e5c;color:#fff;width:100%">' + T('알겠어요', 'Got it') + '</button>';
    if (kind === 'already') h = '<div style="font-size:56px">✅</div><h2 style="margin:6px 0 6px;font:600 26px Georgia,serif">' + T('이미 설치되어 있어요', 'Already installed') + '</h2>' +
      '<p style="margin:0 0 18px;color:#4c5a55">' + T('홈 화면의 <b>Edward English</b> 아이콘으로 열 수 있어요.<br>잠시 뒤 첫 화면으로 이동해요.', 'Open it from the <b>Edward English</b> icon.<br>Taking you to the start page…') + '</p>' +
      '<button data-s="open" style="' + BTN + 'background:#1f6e5c;color:#fff;width:100%">' + T('앱 열기', 'Open the app') + '</button>' +
      '<button data-s="home" style="' + BTN + 'background:none;color:#6b746f;margin-top:6px">' + T('웹으로 계속', 'Continue on the web') + '</button>';
    if (kind === 'done') h = '<div style="font-size:56px">✅</div><h2 style="margin:6px 0 6px;font:600 26px Georgia,serif">' + T('설치 완료!', 'Installed!') + '</h2>' +
      '<p style="margin:0 0 18px;color:#4c5a55">' + T('홈 화면의 <b>Edward English</b> 아이콘으로 언제든 열 수 있어요.<br>잠시 뒤 로그인 화면으로 이동해요.' + (android ? '<br><small style="color:#8a918d">아이콘이 홈 화면에 없으면 앱 목록에서 Edward English를 길게 눌러 <b>홈 화면에 추가</b></small>' : ''), 'Open it anytime from the <b>Edward English</b> icon.<br>Taking you to the login screen…' + (android ? '<br><small style="color:#8a918d">Not on your home screen? Long-press it in the app list → <b>Add to Home</b></small>' : '')) + '</p>' +
      '<button data-s="open" style="' + BTN + 'background:#1f6e5c;color:#fff;width:100%">' + T('앱 열기', 'Open the app') + '</button>';
    sh.innerHTML = '<style>@keyframes eecb{to{transform:translateY(8px)}}</style><div style="background:#fff;border-radius:24px;padding:26px 22px;max-width:360px;width:100%;text-align:center;box-shadow:0 30px 60px rgba(0,0,0,.3)">' + h + '</div>';
    sh.style.alignItems = kind === 'ios' ? 'flex-end' : 'center'; sh.style.display = 'flex';
  }
  function finished() {
    try { localStorage.setItem('eec-installed', '1'); } catch (e) {}
    done.hidden = false; btn.hidden = true; sheet('done');
    setTimeout(function () { location.replace(home); }, android ? 6000 : 3500);
  }
  function install() {
    var p = EEC_PWA.prompt;
    if (!p) { if (ios) { sheet('ios'); return; } if (android) { sheet('android'); return; } mine.scrollIntoView({ behavior: 'smooth', block: 'center' }); mine.animate([{ boxShadow: '0 0 0 6px #c2622d' }, { boxShadow: '0 0 0 0 #c2622d' }], 1400); return; }
    p.prompt();
    p.userChoice.then(function (c) { EEC_PWA.prompt = null; if (c.outcome === 'accepted') finished(); else sh.style.display = 'none'; });
  }
  sh.onclick = function (e) {
    var b = e.target.closest('[data-s]');
    if (!b) { if (e.target === sh && done.hidden) sh.style.display = 'none'; return; }
    if (b.dataset.s === 'install') install();
    else if (b.dataset.s === 'later') sh.style.display = 'none';
    else if (b.dataset.s === 'home') location.replace(home);
    else if (b.dataset.s === 'open') { window.open(appUrl, '_blank'); location.replace(home); }
  };
  btn.onclick = install;

  function refresh() {
    if (window.EEC_PWA && EEC_PWA.standalone()) { done.hidden = false; btn.hidden = true; location.replace(home.replace('web=1', 'app=1')); return; }
    btn.hidden = false;
  }
  var asked = false;
  function autoAsk() { if (isIn) return; if (!asked && !kakao && !(EEC_PWA && EEC_PWA.standalone())) { asked = true; sheet(EEC_PWA.prompt ? 'ask' : 'ios'); } }
  document.addEventListener('eec-installable', function () { refresh(); if (isIn) return; if (asked && sh.style.display === 'flex' && done.hidden) sheet('ask'); else autoAsk(); });
  document.addEventListener('eec-installed', finished);
  var isIn = false;
  if (!kakao && !EEC_PWA.standalone()) EEC_PWA.installed().then(function (yes) {
    if (!yes) return;
    isIn = true; asked = true; done.hidden = false; btn.hidden = true; sheet('already');
    setTimeout(function () { if (sh.style.display === 'flex') location.replace(home); }, 3500);
  });
  if (ios && !kakao) setTimeout(autoAsk, 600);
  if (android && !kakao) setTimeout(function () { if (!isIn && !asked && !EEC_PWA.prompt && !EEC_PWA.standalone()) { asked = true; sheet('android'); } }, 5000);
  refresh();
})();
