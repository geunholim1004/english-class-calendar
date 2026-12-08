/* AI 허브 입구 (ai-hub/) — 마스터(edward100) 전용
   달력 ⚙ 설정 → "🤖 AI 허브" 로 들어옴. 마스터 로그인 + english-class-access/master.json 의 아이디가 edward100 일 때만 열기 단추를 보여 줌.
   AI 허브 자체는 Claude 아티팩트(비공개, Edward의 Claude 계정에서만 열림)라 여기에는 데이터가 없음. */
(function(){
"use strict";
const MASTER_ID = "edward100";
const HUB_URL = "https://claude.ai/artifact/8Nm1t98xmPKgNWkaAuzZFX";
const $ = id => document.getElementById(id);
let auth = null; try{ auth = JSON.parse(localStorage.getItem("eng-class-gh-auth") || "null"); }catch(e){}
const isMaster = () => !!(auth && auth.token && auth.owner && auth.role !== "sub");
const lock = msg => { $("checking").hidden = true; if(msg) $("lockP").textContent = msg; $("locked").hidden = false; };
(async function(){
  if(!isMaster()) return lock();
  try{
    const r = await fetch("https://api.github.com/repos/" + encodeURIComponent(auth.owner) + "/english-class-access/contents/master.json?t=" + Date.now(),
      {headers:{Authorization:"Bearer " + auth.token, Accept:"application/vnd.github.raw"}, cache:"no-store"});
    if(!r.ok) return lock("마스터 아이디를 확인하지 못했어요. 달력에서 마스터(" + MASTER_ID + ")로 다시 로그인해 주세요.");
    const m = await r.json();
    if(!m || m.id !== MASTER_ID) return lock("AI 허브는 마스터 아이디 " + MASTER_ID + " 전용이에요.");
  }catch(e){ return lock("인터넷 연결을 확인한 뒤 다시 열어 주세요."); }
  $("go").href = HUB_URL;
  $("checking").hidden = true; $("ok").hidden = false;
})();
})();
