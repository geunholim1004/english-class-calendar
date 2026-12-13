/* 조용한 선생님 화면 지킴이: t.danel(과 Edward 확인용 t.edward100) 기기에서는 AI 코치·허브·설정 페이지를
   주소로 직접 열어도 바로 수업 달력으로 돌려보냄. 마스터로 로그인한 기기는 그대로. (app.js QUIET_IDS 와 같은 목록) */
(function(){ try {
  var Q = ["t.danel", "t.edward100"], ls = localStorage;
  var a = JSON.parse(ls.getItem("eng-class-gh-auth") || "null");
  var last = String(ls.getItem("eng-class-last-id") || "").toLowerCase();
  var quiet = (a && a.token)
    ? (a.role === "sub" && Q.indexOf(String(a.login || "").toLowerCase()) >= 0)
    : (Q.indexOf(last) >= 0 || ls.getItem("eec-intro") === "teacher");
  if (quiet) { document.documentElement.style.display = "none"; location.replace(new URL("index.html", document.currentScript.src).href); }
} catch (e) {} })();
