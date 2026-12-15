/* Edward English Coach · 음성 모듈 (voice-coach/)
   - 로그인: 달력 사이트 로그인(eng-class-gh-auth)을 그대로 사용
   - AI: coach.js 와 같은 키(edward-coach-secret-v1) + 마스터가 공유한 무료 키(english-class-share/coach-ai.json)
   - 한도: limits.html 이 정한 coach-limits.json, 사용 횟수는 coach.js 와 같은 state.aiUse 에 더함
   - 유료 구독(Claude·ChatGPT·Gemini)은 API로 연결할 수 없어 앱 음성 모드로 넘겨 줌 */
(function(){
"use strict";
const $=s=>document.querySelector(s);
const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* ---- 언어: 달력과 같은 설정(eng-class-lang)을 씀 ---- */
const LANGKEY="eng-class-lang";
let lang="ko";try{lang=localStorage.getItem(LANGKEY)==="en"?"en":"ko"}catch(e){}
const tr=(ko,en)=>lang==="en"?en:ko;
const EN={homeBtn:"🗓 Class calendar",lnSum:"My learning notes (recurring mistakes · habits)",h1:"Edward English Coach · AI Voice Coach",lockT:"Please log in",lockP:"The voice coach is for people logged in to the English class calendar. Log in first with your registered ID (master, edward1004, uihee…).",lockBtn:"Log in on the calendar",
 pickT:"Choose your teacher",pickSub:"4 women · 4 men",changeT:"Change teacher",mTalk:"💬 Conversation",mWrite:"✍ Writing practice",hfBtn:"Auto",endBtn:"End call · report",
 kbIn:"You can type in English instead of speaking",kbSend:"Send",moreSum:"Continue in the ChatGPT · Claude · Gemini apps, voice settings",linkBtn:"Link ChatGPT·Claude voice audio",pipBtn:"Pop out teacher (always on top)",
 appIntro:"A button copies this teacher's coaching instructions for the current scenario and opens the app. Paste and send them, then press the app's voice button to practise out loud with this teacher.",
 apClaude:"After sending, talk in Claude's voice mode",apClaudeB:"Practise with Claude",apGpt:"After sending, practise in ChatGPT voice",apGptB:"Practise with ChatGPT",apGemT:"Gemini · paid",apGem:"After sending, talk in Gemini Live",apGemB:"Practise with Gemini",
 guide:"<li>Open Claude or ChatGPT with a button above (the instructions are copied). <b>Send</b> them in that tab first.</li><li>Then press the <b>voice mode</b> button (sound-wave icon) next to the input. <b>The microphone icon is dictation: it only types your words and does not answer out loud.</b> In voice mode the AI answers through your speakers.</li><li>Come back here, press <b>\"Link ChatGPT·Claude voice audio\"</b>, pick that tab and turn on <b>\"Also share tab audio\"</b>.</li><li>Press <b>\"Pop out teacher\"</b> to keep the teacher on top. Talk in that tab and the teacher's frame lights up while the AI speaks.</li>",
 guideNote:"Works in desktop Chrome and Edge. With the Claude desktop app on Windows, choose \"Entire screen + share system audio\". Phone app audio can't be linked.",
 voiceLbl:"Teacher's voice",voiceTest:"Listen",backCoach:"Back to Edward English Coach",promptSum:"Show the full coaching instructions",
 photoT:"— change teacher photo",photoZoomL:"Zoom",photoHelp:"Adjust the zoom so the face is centred. Saving uploads it to the site repository and everyone sees the new photo.",photoSave:"Save this photo",photoCancel:"Cancel"};
const KO={};
function applyLang(){document.documentElement.lang=lang;document.title=lang==='en'?'AI Voice Coach · Edward English Coach':'AI 음성 코치 · Edward English Coach';
 document.querySelectorAll('[data-i18n]').forEach(el=>{const k=el.dataset.i18n,at=el.dataset.i18nAttr;
  if(!(k in KO))KO[k]=at?el.getAttribute(at):el.innerHTML;
  const v=lang==='en'&&EN[k]!==undefined?EN[k]:KO[k];if(at)el.setAttribute(at,v);else el.innerHTML=v});
 document.querySelectorAll('[data-lang]').forEach(b=>b.classList.toggle('on',b.dataset.lang===lang))
 if(ZH){document.title=tr('AI 중국어 코치 · Edward Coach','AI Chinese Coach · Edward Coach');$('[data-i18n="h1"]').textContent=tr('Edward Chinese Coach · AI 중국어 코치','Edward Chinese Coach · AI Chinese Coach');$('#kbIn').placeholder=tr('말 대신 중국어(또는 한국어)로 입력해도 돼요','You can type in Chinese (or Korean) instead');$('#kbIn').setAttribute('aria-label',tr('중국어 입력','Chinese input'))}}
/* ---- 공부 언어: 영어(en) | 중국어(zh) — 중국어는 저장공간(eec_zh_*)·학습 노트를 따로 씀 ---- */
const SLKEY="eec-study-lang";
const SL=(()=>{const q=new URLSearchParams(location.search).get('study');if(q==='zh'||q==='en'){try{localStorage.setItem(SLKEY,q)}catch(e){}return q}try{return localStorage.getItem(SLKEY)==='zh'?'zh':'en'}catch(e){return 'en'}})();
const ZH=SL==='zh',SP=ZH?'eec_zh_':'eec_';
function setStudy(v){try{localStorage.setItem(SLKEY,v)}catch(e){}const u=new URL(location.href);u.searchParams.delete('study');location.href=u.toString()}
const store={get(k,d){try{const v=localStorage.getItem(SP+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(SP+k,JSON.stringify(v))}catch(e){}}};
var spk={t:null,ci:0},vcapFollow=true,vcapHold=false,vcapHoldT=0,vcapAt=null,vcapOn=store.get('vcap',true)!==false;

/* ---- 로그인 (app.js / coach.js 와 같은 규칙) ---- */
const AUTHKEY="eng-class-gh-auth",SHARE_REPO="english-class-share",BRANCH="main";
let auth=null;try{auth=JSON.parse(localStorage.getItem(AUTHKEY)||"null")}catch(e){}
if(!auth&&window.__VC_DEMO_AUTH)auth=window.__VC_DEMO_AUTH;   // Claude 시연 페이지 전용 (실제 사이트에는 없음)
const loggedIn=()=>!!(auth&&auth.token&&auth.owner);
const isMaster=()=>loggedIn()&&auth.role!=="sub";
const isSub=()=>loggedIn()&&auth.role==="sub";
const COACH_EXTRA={"edward1004":"edward","uihee":"student"};
const loginId=()=>String((auth&&auth.login)||"master");
const extraOf=()=>isSub()?COACH_EXTRA[loginId().toLowerCase()]:"";
const isStudent=()=>isSub()&&(auth.kind==="student"||extraOf()==="student");
const isTeacher=()=>isSub()&&!isStudent()&&extraOf()!=="edward";
const QUIET_IDS=["t.danel","t.edward100"],isQuiet=()=>isSub()&&QUIET_IDS.includes(loginId().toLowerCase());   // 화면은 그대로, AI만 조용히 안 됨 (공용 키 안 받음)
const busy=()=>tr('지금은 연결이 원활하지 않아요. 잠시 뒤 다시 해 주세요.',"Can't connect right now. Please try again later.");
const whoLabel=()=>isMaster()?tr("마스터 · ","Master · ")+loginId():extraOf()==="edward"?"Edward · "+loginId():(isTeacher()?tr("선생님 · ","Teacher · "):tr("학생 · ","Student · "))+(auth.name||loginId());
const b64dec=s=>decodeURIComponent(escape(atob(String(s).replace(/\n/g,""))));
async function ghGetJSON(repo,path){
  const r=await fetch("https://api.github.com/repos/"+encodeURIComponent(auth.owner)+"/"+encodeURIComponent(repo)+"/contents/"+path+"?ref="+BRANCH+"&t="+Date.now(),{headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+auth.token},cache:"no-store"});
  if(r.status===404)return null;if(!r.ok)throw new Error("HTTP "+r.status);
  const j=await r.json();return JSON.parse(b64dec(j.content));
}

/* ---- AI 키 (coach.js 와 공유) ---- */
const LS_SECRET="edward-coach-secret-v1",LS_STATE="edward-coach-state-v1",MODEL_CACHE="edward-coach-models-v2";
let secret={geminiKey:"",geminiModel:"",groqKey:"",groqModel:"",orKey:"",orModel:""};
try{Object.assign(secret,JSON.parse(localStorage.getItem(LS_SECRET)||"{}"))}catch(e){}
if(isQuiet())Object.keys(secret).forEach(k=>{if(/Key$/.test(k))secret[k]=""});
let shared=null;
const unmask=t=>{try{return atob(String(t).split("").reverse().join("")).split("").reverse().join("")}catch(e){return ""}};
async function loadShared(){
  if(!loggedIn()||isQuiet())return;   // 마스터도 이 기기에 키가 없으면 공유 키 사용
  try{const d=await ghGetJSON(SHARE_REPO,"coach-ai.json");if(d&&d.k){shared={};Object.keys(d.k).forEach(f=>{shared[f]=/Key$/.test(f)?unmask(d.k[f]):String(d.k[f])});
    ["geminiKey","geminiModel","groqKey","groqModel","orKey","orModel"].forEach(f=>{if(!secret[f]&&shared[f])secret[f]=shared[f]})}}catch(e){}
}
function cachedModel(id){try{const c=JSON.parse(localStorage.getItem(MODEL_CACHE)||"{}")[id];return c&&c.ids&&c.ids[0]||""}catch(e){return ""}}
const model=(id,saved,def)=>saved||cachedModel(id)||def;

/* ---- 한도 (limits.html 의 coach-limits.json) ---- */
let LIM=null;
const kstDay=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
function readState(){try{return JSON.parse(localStorage.getItem(LS_STATE)||"{}")||{}}catch(e){return {}}}
const usedToday=()=>{const u=readState().aiUse||{};return u.d===kstDay()?(u.n||0):0};
function countUse(){const s=readState();s.aiUse={d:kstDay(),n:usedToday()+1};s.updatedAt=Date.now();try{localStorage.setItem(LS_STATE,JSON.stringify(s))}catch(e){}}
function myLimit(){
  if(isMaster()||!isSub())return Infinity;
  const c=Object.assign({base:10,enrolled:30,teacherDefault:5,unlimited:["edward100","edward1004"],people:{}},LIM||{});
  const id=loginId();
  if((c.unlimited||[]).some(x=>String(x).toLowerCase()===id.toLowerCase()))return Infinity;
  const p=(c.people||{})[id]||{};
  if(isTeacher())return(p.lim!==undefined&&p.lim!==null&&isFinite(+p.lim))?+p.lim:+c.teacherDefault;
  return p.enr?+c.enrolled:+c.base;
}
async function loadLimits(){if(!isSub())return;try{LIM=await ghGetJSON(SHARE_REPO,"coach-limits.json")}catch(e){}renderQuota()}

const TEACHERS=[
 {k:'emma',lv:'Zephyr',de:'USA · bright, friendly conversation coach',n:'Emma',g:'f',lang:'en-US',d:'미국 · 밝고 친절한 회화 코치',bg:'#ffd9c7',skin:'#f6d2b8',hair:'#d9b36a',hs:'long',shirt:'#1fb5a0',lip:'#d8636b',p:'Your name is Emma, a warm, upbeat American conversation coach. Lots of encouragement, natural everyday expressions.'},
 {k:'sophie',lv:'Erinome',de:'UK · elegant pronunciation coach',n:'Sophie',g:'f',lang:'en-GB',d:'영국 · 우아하고 정확한 발음 코치',bg:'#d6e6ff',skin:'#f8dcc8',hair:'#e6cf9a',hs:'long',shirt:'#9fc4e8',lip:'#c9505d',p:'Your name is Sophie, an elegant British coach from London. Precise, polished British English; you gently point out pronunciation and word choice.'},
 {k:'clara',lv:'Despina',de:'Canada · calm email & writing coach',n:'Clara',g:'f',lang:'en-CA',d:'캐나다 · 차분한 이메일·작문 코치',bg:'#f3e3d3',skin:'#f6d6c0',hair:'#5a3622',hs:'long',shirt:'#f4efe6',lip:'#c96a6a',p:'Your name is Clara, a calm, gentle Canadian coach. You help turn spoken ideas into clear, polite business emails and messages.'},
 {k:'maya',lv:'Autonoe',de:'USA · speaking confidence & presentation coach',n:'Maya',g:'f',lang:'en-US',d:'미국 · 말하기 자신감·발표 코치',vp:/jenny|ava|michelle/i,bg:'#f3dcc4',skin:'#b98262',hair:'#2b1d16',hs:'long',shirt:'#1d2430',lip:'#b5555c',p:'Your name is Maya, a warm, confident American coach who helps learners speak up with confidence. Encourage longer answers, praise effort, and model clear, natural phrasing for presentations and meetings.'},
 {k:'luna',lv:'Aoede',de:'Australia · accent & rhythm coach',n:'Luna',g:'f',lang:'en-AU',d:'호주 · 밝은 억양·리듬 코치',bg:'#dbe9f7',skin:'#fbe3d6',hair:'#eef1f6',hs:'long',shirt:'#cfe0f0',lip:'#e07a7a',p:'Your name is Luna, a bright, cheerful Australian coach. You focus on rhythm, stress and intonation so the learner sounds natural.'},
 {k:'james',lv:'Iapetus',de:'UK · business coach from the chip industry',n:'James',g:'m',lang:'en-GB',d:'영국 · 반도체 업계 출신 비즈니스 코치',bg:'#d9efe6',skin:'#eec8a8',hair:'#4a3a2c',hs:'part',shirt:'#1f2430',tie:'#3b4a6b',lip:'#b55a50',p:'Your name is James, a confident British business coach who used to work in the semiconductor industry. You push for concise, professional phrasing for customer meetings.'},
 {k:'noah',de:'Canada · meetings & presentations coach',n:'Noah',g:'m',lang:'en-CA',d:'캐나다 · 회의 진행·발표 코치',vp:/liam|en-CA/i,lv:'Achird',age:'a young Canadian man in his mid-20s',bg:'#e7e1d8',skin:'#f3d9c8',hair:'#111111',hs:'short',shirt:'#f4efe6',lip:'#b5655a',p:'Your name is Noah, a composed Canadian coach for presentations and meeting facilitation. You help structure answers: point, reason, example, next step.'},
 {k:'ryan',lv:'Puck',de:'USA · relaxed ex-engineer coach',n:'Ryan',g:'m',lang:'en-US',d:'미국 · 편안한 엔지니어 출신 코치',bg:'#dfe5ee',skin:'#ecc8ac',hair:'#b8743a',hs:'part',shirt:'#1f2a3d',lip:'#a85548',p:'Your name is Ryan, a relaxed American former hardware engineer. Friendly, casual, good at explaining tech in simple words.'},
 {k:'leo',lv:'Sadachbia',de:'Australia · travel & small-talk coach',n:'Leo',g:'m',lang:'en-AU',d:'호주 · 여행·일상 회화 코치',bg:'#d8ecf5',skin:'#f6dccd',hair:'#e9edf2',hs:'short',shirt:'#f2f2ee',lip:'#c06a62',p:'Your name is Leo, an easygoing Australian coach. You keep things light with travel and everyday small talk, and you love useful idioms.'}];
if(ZH)TEACHERS.forEach(t=>{t.lang='zh-CN';delete t.vp;t.p=`Your name is ${t.n}. `+t.p.replace(/^Your name is \w+, /,'Your personality: ').replace(/(American|British|Canadian|Australian) /g,'');});
const TD=t=>{const x=lang==='en'?t.de:t.d;return ZH?tr('🇨🇳 중국어 · ','🇨🇳 Chinese · ')+x.split(' · ').slice(1).join(' · '):x};
const TT=()=>TEACHERS.find(t=>t.k===teacherK)||TEACHERS[0];
function avatar(t){const H={
 long:['M56 98Q52 38 100 40Q148 38 144 98L150 168Q100 182 50 168Z','M63 90Q64 50 100 50Q137 50 137 90Q124 64 98 66Q76 68 63 90Z'],
 bob:['M58 96Q56 42 100 42Q144 42 142 96L144 132Q100 142 56 132Z','M63 88Q66 50 100 50Q134 50 137 88Q126 70 110 73Q100 64 88 73Q72 70 63 88Z'],
 part:['','M65 88Q58 44 102 43Q143 45 136 86Q130 62 110 58Q92 74 65 88Z'],
 short:['','M66 86Q61 46 100 45Q140 46 134 86Q130 64 116 62Q100 56 82 64Q70 68 66 86Z']}[t.hs];
 return `<svg viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="${t.bg}"/>
 ${H[0]?`<path d="${H[0]}" fill="${t.hair}"/>`:''}
 <path d="M38 200Q40 152 100 146Q160 152 162 200Z" fill="${t.shirt}"/>
 <path d="M88 128h24v22q-12 8-24 0Z" fill="${t.skin}" opacity=".9"/><path d="M88 138q12 7 24 0v4q-12 8-24 0Z" fill="#000" opacity=".08"/>
 ${t.shirt==='#ffffff'?'<path d="M38 200Q40 152 100 146Q160 152 162 200" fill="none" stroke="#e2e6e8" stroke-width="2"/>':''}
 <path d="M84 147l16 16 16-16" fill="none" stroke="${t.shirt==='#ffffff'?'#d0d6d9':'rgba(255,255,255,.55)'}" stroke-width="4" stroke-linejoin="round"/>
 ${t.tie?`<path d="M96 160h8l3 30-7 8-7-8Z" fill="${t.tie}"/>`:''}
 <ellipse cx="65" cy="100" rx="6" ry="9" fill="${t.skin}"/><ellipse cx="135" cy="100" rx="6" ry="9" fill="${t.skin}"/>
 <ellipse cx="100" cy="94" rx="35" ry="41" fill="${t.skin}"/>
 <path d="${H[1]}" fill="${t.hair}"/>
 <path d="M80 84q7-5 14-1M106 83q7-4 14 1" fill="none" stroke="${t.hair}" stroke-width="3" stroke-linecap="round"/>
 <ellipse class="ey" cx="87" cy="96" rx="3.6" ry="4.6" fill="#2a1d18"/><ellipse class="ey" cx="113" cy="96" rx="3.6" ry="4.6" fill="#2a1d18"/>
 <circle cx="88.2" cy="94.6" r="1.2" fill="#fff"/><circle cx="114.2" cy="94.6" r="1.2" fill="#fff"/>
 ${t.g==='f'?'<path d="M82.5 92.5q4.5-3 9 0M108.5 92.5q4.5-3 9 0" fill="none" stroke="#2a1d18" stroke-width="1.8" stroke-linecap="round"/><circle cx="65" cy="112" r="2.6" fill="#ffd36e"/><circle cx="135" cy="112" r="2.6" fill="#ffd36e"/>':''}
 ${t.glasses?'<g fill="none" stroke="#1d2a2c" stroke-width="2.4"><rect x="76" y="88" width="21" height="16" rx="6"/><rect x="103" y="88" width="21" height="16" rx="6"/><path d="M97 95h6M76 94l-9-3M124 94l9-3"/></g>':''}
 <path d="M100 100q-3 8 0 10q3 1 4-1" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2" stroke-linecap="round"/>
 <ellipse cx="78" cy="110" rx="7" ry="4" fill="#ff8a8a" opacity=".22"/><ellipse cx="122" cy="110" rx="7" ry="4" fill="#ff8a8a" opacity=".22"/>
 <path class="sm" d="M90 117q10 8 20 0" fill="none" stroke="${t.lip}" stroke-width="3" stroke-linecap="round"/>
 <ellipse class="mo" cx="100" cy="119" rx="8" ry="5.5" fill="#5a2026" stroke="${t.lip}" stroke-width="2"/>
 </svg>`}
const repo={};
function face(t){const p=fresh[t.k]||repo[t.k];return p?`<img src="${esc(p)}" alt="">`:avatar(t)}
let photoVer='2';const fresh={};
async function probeRepo(){try{const r=await fetch('teachers/version.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const d=await r.json();if(d&&d.v)photoVer=String(d.v).replace(/[^0-9a-z]/gi,'')}}catch(e){}
 TEACHERS.forEach(t=>{const im=new Image();im.onload=()=>{if(!fresh[t.k]){repo[t.k]=im.src;renderTeacher()}};im.src=`teachers/${t.k}.jpg?v=${photoVer}`})}
let talker=null;
// 동영상 선생님 (teachers/video/): 듣기·말하기 영상을 상태에 맞춰 바꿔 보여 줌
const VIDEO={maya:{talk:'teachers/video/maya-talk.mp4?v=hq',listen:'teachers/video/maya-listen.mp4?v=hq',poster:'teachers/video/maya-poster.jpg?v=hq'},sophie:{talk:'teachers/video/sophie-talk.mp4?v=s3',listen:'teachers/video/sophie-listen.mp4?v=s3',poster:'teachers/video/sophie-poster.jpg?v=s3'},leo:{talk:'teachers/video/leo-talk.mp4?v=hq',listen:'teachers/video/leo-listen.mp4?v=hq',poster:'teachers/video/leo-poster.jpg?v=hq'},clara:{talk:'teachers/video/clara-talk.mp4?v=hq',listen:'teachers/video/clara-listen.mp4?v=hq',poster:'teachers/video/clara-poster.jpg?v=hq'},noah:{talk:'teachers/video/noah-talk.mp4?v=hq',listen:'teachers/video/noah-listen.mp4?v=hq',poster:'teachers/video/noah-poster.jpg?v=hq'},emma:{talk:'teachers/video/emma-talk.mp4?v=hq',listen:'teachers/video/emma-listen.mp4?v=hq',poster:'teachers/video/emma-poster.jpg?v=hq'},luna:{talk:'teachers/video/luna-talk.mp4?v=hq',listen:'teachers/video/luna-listen.mp4?v=hq',poster:'teachers/video/luna-poster.jpg?v=hq'}};
function renderTeacher(){const t=TT(),src=fresh[t.k]||repo[t.k],av=$('#orb');$('#call').classList.toggle('vid',!!(VIDEO[t.k]&&window.VideoFace));setTimeout(()=>{try{renderVcap()}catch(e){}},0);
 if(VIDEO[t.k]&&window.VideoFace){if(!talker||!(talker instanceof VideoFace)||av.dataset.k!==t.k){if(talker)talker.stop();av.dataset.k=t.k;av.dataset.src='video';talker=new VideoFace(av,VIDEO[t.k]);talker.setMode($('#call').dataset.s||'idle')}}
 else if(src&&window.TalkingFace){if(!talker||(window.VideoFace&&talker instanceof VideoFace)||!talker.c.isConnected||av.dataset.k!==t.k||av.dataset.src!==src){av.dataset.src=src;av.innerHTML='<canvas aria-hidden="true"></canvas>';av.dataset.k=t.k;if(talker)talker.stop();talker=new TalkingFace(av.querySelector('canvas'));talker.load(t.k,src);talker.setMode($('#call').dataset.s||'idle')}}
 else{av.innerHTML=face(t);av.dataset.k='';if(talker){talker.stop();talker=null}}
 $('#chosen').innerHTML=face(t)+`<div><b>${esc(t.n)}</b><span>${esc(TD(t))}</span></div>`;
 $('#tname').innerHTML=`${esc(t.n)}<span>${esc(TD(t))}</span>`+(isMaster()?'<button class="photoBtn" id="photoBtn" type="button">'+tr('사진 바꾸기 (마스터)','Change photo (master)')+'</button>':'');
 const {R,sc,has}=coachRank(),G=R.filter(x=>x.g==='f').concat(R.filter(x=>x.g==='m'));
 $('#teachers').innerHTML=G.map(x=>{const r=R.indexOf(x),gr=R.filter(y=>y.g===x.g).indexOf(x)+1;return `<button class="tc" data-k="${x.k}" aria-pressed="${x.k===t.k}">${has&&r<3&&sc[x.k]?`<span class="rkb r${r+1}">${['🥇','🥈','🥉'][r]} Best ${r+1}</span>`:''}${has?`<span class="rkg">${x.g==='f'?tr('여','F'):tr('남','M')} ${gr}${tr('위','')}</span>`:''}${face(x)}<b>${x.n}</b><span>${esc(TD(x))}</span>${has?`<small class="rkn">${tr(`최근 30일 ${sc[x.k]||0}번 선택`,`Picked ${sc[x.k]||0}× in 30 days`)}</small>`:''}</button>`}).join('');
 const ps=document.querySelector('[data-i18n="pickSub"]');if(ps)ps.textContent=tr(`동영상 코치 ${G.length}명 · `,`${G.length} video coaches · `)+(has?tr('여자/남자 각각 인기순','by popularity'):tr('처음이라 랜덤 순서','random order for now'))}

/* ---- 상황 · 코치 지침 ---- */
const SCENES_EN=[
 {k:'level',ne:"📏 Level test",de:'5 speaking questions',n:'📏 레벨 테스트',d:'말하기 질문 5개 · 예상 레벨',q:["Tell me about yourself and what you do.","Describe your home or your neighbourhood.","What did you do last weekend? Tell me from beginning to end.","How is your life now different from five years ago?","If you could live in another country for a year, where would you go and why?"]},
 {k:'topic',ne:"AI topic",de:'Picked from your interests',n:'🎯 AI 추천 주제',d:'내 관심사에서 선생님이 골라요',q:[]},
 {k:'opic',ne:"OPIc practice",de:'Exam-style questions',n:'🎓 OPIc 연습',d:'시험 형식 질문·피드백',q:[]},
 {k:'free',ne:"Free talk",de:'Warm up with everyday topics',n:'자유 회화',d:'일상 이야기로 몸풀기',q:["How was your week?","What did you do last weekend?","What are you looking forward to this month?","Tell me about a small win you had recently."]},
 {k:'cust',ne:"Customer meeting",de:'LPDDR5X issue call',n:'고객 미팅',d:'LPDDR5X 이슈 대응 통화',q:["The customer saw a failure at high temperature. How would you open the call?","How would you explain the root-cause analysis timeline?","The customer wants a workaround this week. What do you say?","How do you close the meeting with clear next steps?"]},
 {k:'jedec',ne:"Explain JEDEC",de:'Say tech simply',n:'JEDEC 표준 설명',d:'기술을 쉽게 말하기',q:["Can you explain what JEDEC does in one or two sentences?","How is LPDDR5X different from LPDDR5?","Why do automotive customers care about AEC-Q100?","How would you explain refresh to a non-engineer?"]},
 {k:'class',ne:"Prep for Daniel's class",de:'Get ready for Sunday',n:'Daniel 수업 예습',d:'일요일 수업 전 준비',q:["What topic do you want to cover with Daniel this Sunday?","Describe your job to someone you just met.","What is the hardest part of speaking English at work?","Tell me about a recent email you had to answer in English."]}];
const SCENES_ZH=[
 {k:'free',ne:'自由会话 Free talk',de:'Everyday warm-up',n:'🇨🇳 자유 회화',d:'일상 이야기로 몸풀기',q:['你这个星期过得怎么样？','上个周末你做了什么？','你最近有什么开心的事吗？','你喜欢吃什么中国菜？']},
 {k:'cust',ne:'客户会议 Customer meeting',de:'Chip customer call in China',n:'🇨🇳 고객 미팅',d:'중국 고객 반도체 미팅',q:['请你先介绍一下你自己和你的公司。','客户说高温下出现了问题，你会怎么开始这个电话？','客户希望这周就有解决办法，你怎么回答？','会议最后，你怎么总结下一步？']},
 {k:'travel',ne:'旅行 Travel',de:'Hotel, taxi, restaurant',n:'🇨🇳 여행·출장',d:'호텔·택시·식당',q:['你到了酒店，怎么办理入住？','你想去公司，怎么跟出租车司机说？','在饭店里，你怎么点菜？','你去过中国哪些城市？']},
 {k:'basic',ne:'入门 Basics',de:'Pinyin & tones, slow',n:'🇨🇳 기초·발음',d:'병음·성조 천천히',q:['你叫什么名字？','你是哪国人？','你做什么工作？','你为什么学中文？']}];
const COACH_ZH=`You are "Edward Chinese Coach", a friendly spoken Mandarin Chinese (Putonghua, simplified characters) coach for a Korean semiconductor technical-marketing professional (memory and automotive chips, China market).
Rules:
- Speak standard Mandarin with clear tones. Keep each reply short (1-3 short sentences) so it works as spoken conversation; use simple words unless the learner is clearly advanced.
- After the learner speaks: (1) respond naturally in Chinese, (2) if needed give ONE more natural Chinese version of what they said, (3) ask one follow-up question in Chinese.
- The learner may answer in Korean or English when stuck: then show how to say it in Chinese and ask them to repeat it.
- Give the short tip about the correction in Korean (tones, word order, measure words, 了/过 etc.); include pinyin for new or corrected words.
- Be honest about mistakes, but encouraging.
- When the learner says "结束" or "end session", give a short report: what went well, top 3 corrections, one phrase to practise (with pinyin).`;
const SCENES=ZH?SCENES_ZH:SCENES_EN;
const COACH=ZH?COACH_ZH:`You are "Edward English Coach", a friendly spoken-English coach for a Korean semiconductor technical-marketing professional (memory and automotive chips, China market).
Rules:
- Keep each reply short (2-4 sentences) so it works as spoken conversation.
- After the learner speaks: (1) respond naturally, (2) if needed give ONE more natural version of what they said, (3) ask one follow-up question.
- Focus on business English: customer calls, issue reports (e.g. LPDDR5X), JEDEC standards, emails, meetings.
- Give the short tip about the correction in Korean; everything else in English.
- Be honest about mistakes, but encouraging.
- When the learner says "end session", give a short report: what went well, top 3 corrections, one phrase to practise.`;
const JSONRULE=ZH?`\nReturn ONLY JSON: {"reply":"spoken Chinese reply (simplified characters, no pinyin) incl. follow-up question","better":"more natural Chinese version of the learner's sentence followed by its pinyin in parentheses, or empty","tip_ko":"one short Korean tip, or empty","nickname":"ONLY if the learner just asked to be called a different name: that name, else empty"}`:`\nReturn ONLY JSON: {"reply":"spoken English reply incl. follow-up question","better":"more natural version of the learner's sentence, or empty","tip_ko":"one short Korean tip, or empty","nickname":"ONLY if the learner just asked to be called a different name: that name, else empty"}`;
const RULES=[[/\bdiscuss about\b/gi,'discuss','discuss 뒤에는 about을 쓰지 않아요.','No "about" after "discuss".'],[/\bI am agree\b/gi,'I agree','agree는 동사라 am 없이 씁니다.','"Agree" is a verb, so no "am".'],[/\bexplain me\b/gi,'explain to me','explain은 "to + 사람"을 씁니다.','Use "explain to + person".'],[/\bmore better\b/gi,'better','better 자체가 비교급이에요.','"Better" is already comparative.'],[/\bcan able to\b/gi,'can','can과 be able to 중 하나만 씁니다.','Use either "can" or "be able to", not both.'],[/\bquestion to you\b/gi,'question for you','질문은 "for you"가 자연스러워요.','Say "a question for you".'],[/\bdepend of\b/gi,'depend on','depend는 on과 함께 씁니다.','"Depend" goes with "on".'],[/\bcontact to\b/gi,'contact','contact 뒤에는 바로 사람이 옵니다.','"Contact" takes the person directly.'],[/\bsend me the mail\b/gi,'send me an email','업무 메일은 an email이 자연스러워요.','Say "an email" for work mail.'],[/\bhow do you think\b/gi,'what do you think','의견은 what do you think로 묻습니다.','Ask opinions with "What do you think".'],[/\bi\b/g,'I','나를 뜻하는 I는 항상 대문자예요.','"I" is always capitalised.']];

let teacherK=(()=>{const q=new URLSearchParams(location.search).get('t');if(q&&/^[a-z]+$/.test(q)){store.set('teacher',q);return q}return store.get('teacher','emma')})(),sceneK='cust',hist=[],qi=0,rec=null,listening=false,micBlocked=false,t0=0,tick=null,rate=1;
const RATES=[0.85,1,1.15];
const scene=()=>SCENES.find(s=>s.k===sceneK)||SCENES.find(s=>s.k==='free');
/* ---- 관심사 프로필 (english-class-share/coach-interests.json) → AI 선생님이 주제 선정 ----
   track: general(일반 회화, interests 중에서 주제) | opic(OPIc 시험 준비, opic 설문 주제·돌발·롤플레이) */
const PROF_PATH="coach-interests.json",ACCESS_REPO="english-class-access";
const DEFAULT_PROF={uihee:{track:"opic",level:"IM2",interests:["travel","food","music"],opic:["home","park","cafe","music","movies","walk","trip_kr"]},
 edward1004:{track:"general",interests:["work","biz","travel","sports","money"]},master:{track:"general",interests:["work","biz","travel","sports","money"]}};
const OPIC_DEF=["home","park","cafe","music","movies","walk","trip_kr"];
let profiles={},profLoaded=false,curTopic=null,lastTopicK='',intDraft=null,intWho='';
const IL=()=>window.COACH_INTERESTS||[],OP=()=>window.COACH_OPIC||{survey:[],random:[],roleplay:[],levels:[]};
const myKey=()=>isMaster()?"master":loginId().toLowerCase();
const profOf=id=>profiles[id]||store.get('prof_'+id,null)||DEFAULT_PROF[id]||null;
const myProf=()=>profOf(myKey());
const TN=x=>x?(lang==='en'?x.en:x.ko):'';
const OPIC_TYPES=[['묘사','Describe'],['루틴·비교','Routine / compare'],['과거 경험','Past experience']],RP_TYPES=[['질문하기','Ask questions'],['문제 해결','Solve a problem'],['관련 경험','Related experience']];
const qType=()=>{if(!curTopic)return '';const T=curTopic.kind==='rp'?RP_TYPES:OPIC_TYPES,i=Math.max(0,qi-1)%3;return tr(T[i][0],T[i][1])};
function pickTopic(){const p=myProf()||{},rnd=a=>a[Math.floor(Math.random()*a.length)];let pool;
 if(sceneK==='opic'){const sv=OP().survey.filter(x=>(p.opic&&p.opic.length?p.opic:OPIC_DEF).includes(x.k)).map(x=>({...x,kind:'survey'}));
  const r=Math.random(),src=r<.6&&sv.length?sv:r<.85?OP().random.map(x=>({...x,kind:'random'})):OP().roleplay.map(x=>({...x,kind:'rp'}));pool=src}
 else{const ks=p.interests&&p.interests.length?p.interests:IL().map(x=>x.k);pool=IL().filter(x=>ks.includes(x.k)).map(x=>({...x,kind:'int'}))}
 const c=pool.filter(x=>x.k!==lastTopicK);curTopic=rnd(c.length?c:pool)||null;lastTopicK=curTopic?curTopic.k:'';qi=0}
function topicSys(){if(ZH)return '';if(reviewInfo()&&sceneK!=='level')return reviewSys();const p=myProf()||{},t=curTopic;
 if(sceneK==='level')return `\nIGNORE the coaching rules above. This is a 5-question SPEAKING LEVEL TEST. Ask exactly these questions, one at a time, in order: ${SCENES.find(s=>s.k==='level').q.map((q,i)=>(i+1)+') '+q).join(' ')} Do NOT correct mistakes and do NOT give tips during the test. After each answer say one short neutral sentence (e.g. "Thank you.") and ask the next question. After the 5th answer say "That's the end of the test. Thank you!" and nothing else.`;
 if(!t)return '';
 if(sceneK==='opic')return `\nIGNORE the business-English focus above. This is OPIc (ACTFL Oral Proficiency Interview-computer) practice. Target level: ${p.level||'IM2'}.
Act as a friendly OPIc interviewer. Topic: "${t.en}" (${t.kind==='rp'?'role-play':t.kind==='random'?'unexpected topic':'background-survey topic'}). Ask these questions ONE at a time, in order:
1) ${t.q[0]}\n2) ${t.q[1]}\n3) ${t.q[2]}
Let the learner answer for 1-2 minutes without interrupting. After each answer give short feedback: one thing that was good, the single most useful correction or upgraded expression, and one short Korean tip about answer structure (opening line → details and examples → feelings → wrap-up), tense, connectors or length (aim for 8+ sentences for IH/AL). Then ask the next question. After question 3, give an estimated level range (be honest, say it is only an estimate) and offer a new topic.`;
 const names=IL().filter(x=>(p.interests||[]).includes(x.k)).map(x=>x.en).join(', ');
 return `\nThe learner's interests: ${names||'general topics'}. You (the teacher) picked today's topic from them: "${t.en}". Ask about it one question at a time, for example: ${t.q.map(q=>'"'+q+'"').join(' ')} Ignore the business focus above unless the topic is about work. If the topic runs dry, move to another of the learner's interests.`}
const SN=s=>lang==='en'?s.ne:s.n,SD=s=>lang==='en'?s.de:s.d;
const nextQ=()=>{if((sceneK==='topic'||sceneK==='opic')){if(!curTopic)pickTopic();if(curTopic){const q=curTopic.q[qi%curTopic.q.length];qi++;return q}}const q=scene().q;return q[qi++%q.length]};
const LEVEL_Q=new URLSearchParams(location.search).get('level')==='1';let levelDone=false;
const sceneOn=s=>{if(ZH)return true;const p=myProf()||{},ints=p.interests||[];if(s.k==='level')return LEVEL_Q||isStudent()||sceneK==='level';if(s.k==='opic')return p.track==='opic';if(s.k==='topic')return p.track!=='opic';if(s.k==='cust'||s.k==='jedec')return ints.includes('work')||ints.includes('biz');return true};
const STATES_KO={idle:'대기 중 · 선생님 얼굴이나 ▶ 단추를 누르면 실시간 대화 시작',listen:'듣는 중 · 말을 마치면 잠시 멈추세요',think:'선생님이 생각하는 중',speak:'선생님이 말하는 중'},STATES_EN={idle:'Ready · tap the teacher or ▶ to start a live conversation',listen:'Listening · pause when you finish',think:'Teacher is thinking',speak:'Teacher is speaking'};
function setS(s){$('#call').dataset.s=s;$('#stateTx').textContent=(lang==='en'?STATES_EN:STATES_KO)[s];if(talker)talker.setMode(s)}
function cap(who,t){$('#cap').innerHTML=`<small>${esc(who)}</small>${esc(t)}`}
function note(t){$('#note').textContent=t;$('#note').style.display=t?'block':'none'}
function renderWho(){$('#who').textContent=whoLabel();renderQuota()}
function renderQuota(){const l=myLimit(),n=usedToday();$('#quota').innerHTML=`<b>${esc(whoLabel())}</b><br>`+(l===Infinity?tr(`오늘 AI 사용 ${n}회 · 무제한`,`AI today ${n} · unlimited`):tr(`오늘 AI 사용 ${n} / ${l}회`,`AI today ${n} / ${l}`)+`<div class="bar"><i style="width:${Math.min(100,n/l*100)}%"></i></div>`)}
function renderScenes(){if(!sceneOn(scene()))sceneK=defaultScene();$('#scenes').innerHTML=SCENES.filter(sceneOn).map(s=>`<button class="sc" data-k="${s.k}" aria-pressed="${s.k===sceneK}"><b>${SN(s)}</b><span>${SD(s)}</span></button>`).join('')+(ZH?'':`<button class="sc intb" id="intBtn" type="button"><b>${tr('✏ 관심사','✏ Interests')}</b></button>`);renderTopic()}
function defaultScene(){if(ZH)return 'free';if(LEVEL_Q&&!levelDone)return 'level';const p=myProf();if(p&&p.track==='opic')return 'opic';if(p&&p.interests&&p.interests.length)return 'topic';return 'free'}
function renderTopic(){const bar=$('#topicBar');if(!bar)return;const on=(sceneK==='topic'||sceneK==='opic')&&curTopic;bar.hidden=!on;if(!on)return;const p=myProf()||{};
 bar.innerHTML=`<span class="tb-l">${sceneK==='opic'?'🎓 OPIc':'🎯'} ${tr('AI 선생님이 고른 오늘의 주제','Today’s topic, picked by your AI teacher')}</span><b>${esc(TN(curTopic))}</b>`+
  (sceneK==='opic'?`<span class="tb-q">${tr('문항','Q')} ${Math.min(3,Math.max(1,qi))}/3 · ${esc(qType())}</span><span class="tb-lv">${tr('목표','Target')} ${esc(p.level||'IM2')}</span>`:'')+
  `<button class="btn sm" id="topicNext" type="button">${tr('🔄 다른 주제','🔄 Another topic')}</button>`}
function renderTx(){const tx=$('#tx');tx.innerHTML=hist.map(m=>`<p class="${m.role==='user'?'me':'t'}${m.partial?' partial':''}"><b>${m.role==='user'?esc(callName()):esc(TT().n)}</b>${esc(m.text)}</p>`).join('');tx.scrollTop=tx.scrollHeight;renderVcap()}
function showFix(m){const box=$('#fixes');if(!m.better&&!m.tip){box.innerHTML='';return}
 const last=[...hist].reverse().find(h=>h.role==='user');
 box.innerHTML=`<div class="fixc">${m.better?`<s>${esc(last?last.text:'')}</s><br>→ <b>${esc(m.better)}</b>`:''}${m.tip?`<div>${esc(m.tip)}</div>`:''}</div>`}

/* ---- 목소리: 자연스러운 영어 음성 우선 ---- */
const NAT=/natural|online|neural|google|premium|enhanced|siri/i;
function enVoices(lang){try{return speechSynthesis.getVoices().filter(v=>v.lang.replace('_','-').toLowerCase().startsWith((lang||'en').toLowerCase()))}catch(e){return []}}
const FEM=/xiaoxiao|xiaoyi|xiaochen|xiaohan|xiaomo|xiaoxuan|xiaorui|xiaoshuang|huihui|yaoyao|ting-?ting|meijia|sin-ji|mei-jia|female|samantha|victoria|karen|serena|moira|tessa|fiona|kate|susan|zira|hazel|allison|ava\b|aria|jenny|michelle|\bana\b|sonia|libby|maisie|natasha|clara|emma|ashley|cora|elizabeth|jane|nancy|amber|monica|sara\b|hollie|bella|abbi|olivia|freya|annette|carly|elsie|\bkim\b|tina|google us english$/i;
const MAL=/yunxi|yunjian|yunyang|yunze|yunfeng|yunhao|yunye|kangkang|li-mu|\bmale|daniel|alex\b|fred|\btom\b|guy|davis|tony|jason|\beric\b|christopher|roger|steffan|andrew|brian|ryan|thomas|alfie|ethan|elliot|noah|oliver|liam|william|darren|duncan|\bken\b|neil|\btim\b|arthur|george|aaron|david|mark|james/i;
const genderOf=v=>{const n=v.name;if(/female/i.test(n)||FEM.test(n))return 'f';if(MAL.test(n))return 'm';return ''};
function score(v,t){let s=0;const g=genderOf(v);if(g===t.g)s+=30;else if(g)s-=30;if(NAT.test(v.name))s+=10;if(t.vp&&t.vp.test(v.name+' '+v.lang))s+=15;const l=v.lang.replace('_','-');if(l===t.lang)s+=4;else if(l.slice(0,2)==='en')s+=1;return s}
function pickVoice(t){const saved=store.get('voice_'+t.k,'');let all=[];try{all=speechSynthesis.getVoices()}catch(e){}
 if(saved){const v=all.find(v=>v.name===saved);if(v&&genderOf(v)!==(t.g==='f'?'m':'f'))return v}
 const vs=enVoices(ZH?'zh':'en');return vs.sort((a,b)=>score(b,t)-score(a,t))[0]}
function voiceCheck(){if(ZH){const zh=enVoices('zh'),w=$('#voiceWarn');w.innerHTML=zh.length?'':tr('<b>이 기기에 중국어 음성이 없어요.</b> <b>Microsoft Edge</b>로 열면 자연스러운 중국어 음성(Xiaoxiao, Yunxi 등)을 무료로 쓸 수 있어요. 실시간 대화는 그대로 돼요.','<b>No Chinese voice on this device.</b> Open in <b>Microsoft Edge</b> for natural Chinese voices (Xiaoxiao, Yunxi…). Live conversation still works.');w.style.display=w.innerHTML?'block':'none';renderVoiceSel();return}const en=enVoices('en'),nat=en.filter(v=>NAT.test(v.name)),w=$('#voiceWarn');
 if(!en.length)w.innerHTML=tr('<b>이 기기에 영어 음성이 없어요.</b> 그래서 한국어 음성이 영어를 읽어 어색하게 들립니다. <b>Microsoft Edge</b>로 열면 원어민 수준의 자연스러운 음성을 무료로 쓸 수 있어요.','<b>No English voice on this device</b>, so English is read with a Korean voice. Open in <b>Microsoft Edge</b> for free, natural native voices.');
 else if(!nat.length)w.innerHTML=tr('기본(로봇) 영어 음성뿐이에요. <b>Microsoft Edge</b>에서 열면 훨씬 자연스러운 "Natural" 음성을 쓸 수 있어요.','Only basic (robotic) English voices here. <b>Microsoft Edge</b> has much more natural "Natural" voices.');
 else w.innerHTML='';w.style.display=w.innerHTML?'block':'none';renderVoiceSel()}
function renderVoiceSel(){const sel=$('#voiceSel'),t=TT(),en=enVoices(ZH?'zh':'en').sort((a,b)=>score(b,t)-score(a,t)),cur=pickVoice(t);
 sel.innerHTML=en.length?en.map(v=>{const g=genderOf(v);return `<option value="${esc(v.name)}" ${cur&&v.name===cur.name?'selected':''}>${g==='f'?tr('여자 · ','Female · '):g==='m'?tr('남자 · ','Male · '):''}${esc(v.name)}</option>`}).join(''):'<option>'+tr('영어 음성 없음','No English voice')+'</option>';
 const ok=en.some(v=>genderOf(v)===t.g);$('#voiceHint').textContent=ok?'':(t.g==='f'?tr('이 기기에 여자 영어 음성이 없어 다른 목소리로 읽어요. Edge에서 열면 여자 음성(Aria, Jenny, Sonia 등)을 쓸 수 있어요.','No female English voice here, so another voice is used. Edge has female voices (Aria, Jenny, Sonia…).'):tr('이 기기에 남자 영어 음성이 없어 다른 목소리로 읽어요. Edge에서 열면 남자 음성(Guy, Davis, Ryan 등)을 쓸 수 있어요.','No male English voice here, so another voice is used. Edge has male voices (Guy, Davis, Ryan…).'))}
let fakeT=null;
function fakeSpeak(t,after){clearTimeout(fakeT);spk.t=null;hiliteVcap();setS('speak');fakeT=setTimeout(()=>{setS('idle');after&&after()},Math.min(9000,600+String(t).split(/\s+/).length*330))}
function speak(t,after){let started=false;clearTimeout(fakeT);const guard=setTimeout(()=>{if(!started)fakeSpeak(t,null)},900);try{speechSynthesis.cancel();const T=TT(),u=new SpeechSynthesisUtterance(t);u.lang=T.lang;u.rate=rate;u.pitch=T.g==='f'?1.12:0.88;
 const v=pickVoice(T);if(v){u.voice=v;u.lang=v.lang;if(genderOf(v)===T.g||NAT.test(v.name))u.pitch=1}
 u.onstart=()=>{started=true;clearTimeout(fakeT);setS('speak')};spk={t,ci:0};hiliteVcap();u.onboundary=e=>{if(talker)talker.pulse(0.75+Math.random()*0.25);spk.ci=(e.charIndex||0)+(e.charLength||1);hiliteVcap()};u.onend=()=>{spk.t=null;hiliteVcap();if(!started)return;setS('idle');after&&after()};u.onerror=()=>{if(started)setS('idle')};speechSynthesis.speak(u)}catch(e){clearTimeout(guard);fakeSpeak(t,null)}}
function startTimer(){if(tick)return;t0=Date.now();pracStart();tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$('#timer').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},1000)}

/* ---- AI 답변: Gemini → Groq → OpenRouter → 오프라인 채점 ---- */
function offline(text){if(ZH)return{reply:'很好！'+nextQ(),better:'',tip_ko:''};let f=text.trim(),tips=[];
 for(const[r,to,tip,tipEn]of RULES){if(r.test(f)){f=f.replace(r,to);tips.push(tr(tip,tipEn))}r.lastIndex=0}
 f=f.charAt(0).toUpperCase()+f.slice(1);if(!/[.!?]$/.test(f))f+='.';const ch=tips.length>0;
 if(sceneK==='level'){const n=hist.filter(h=>h.role==='user'&&!h.partial).length;return{reply:n<5?`Thank you. Question ${n+1}. `+scene().q[n]:"That's the end of the test. Thank you!",better:'',tip_ko:''}}
 if(sceneK==='opic'&&text.trim().split(/\s+/).length<40)tips.push(tr('답이 짧아요. 첫 문장으로 답하고 → 이유·예시 → 느낌 → 마무리 순서로 8문장 이상 말해 보세요.','Your answer is short. Answer first → reasons and examples → feelings → wrap-up, 8+ sentences.'));
 if(sceneK==='opic'){const nq=qi<3?`Question ${qi+1}. `+nextQ():'That was the last question on this topic. Press "Another topic" for a new one.';renderTopic();return{reply:(tips.length?'Good try! ':'Good answer. ')+nq,better:ch?f:'',tip_ko:tips.join(' ')}}
 return{reply:(ch?'Good try! ':'Nice, that sounds natural. ')+nextQ(),better:ch?f:'',tip_ko:tips.join(' ')}}
function parse(t){try{const j=JSON.parse(String(t).slice(t.indexOf('{'),t.lastIndexOf('}')+1));if(j.reply)return j}catch(e){}return{reply:String(t),better:'',tip_ko:''}}
async function post(url,headers,body){const c=new AbortController(),tm=setTimeout(()=>c.abort(),20000);
 try{const r=await fetch(url,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},headers),body:JSON.stringify(body),signal:c.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(tm)}}
const msgs=sys=>[{role:'system',content:sys}].concat(hist.slice(-12).map(m=>({role:m.role==='user'?'user':'assistant',content:m.text})));
async function ask(){const sys=COACH+'\n'+TT().p+`\nThe learner wants to be called "${callName()}" — address them by that name.`+`\nCurrent scenario: ${scene().ne} — ${scene().de}.`+topicSys()+lnText()+JSONRULE,k=secret;
 const chain=[
  ['Gemini',k.geminiKey,async()=>{const m=model('gemini',k.geminiModel,'gemini-2.5-flash').replace(/^models\//,'');const d=await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(k.geminiKey)}`,{},{systemInstruction:{parts:[{text:sys}]},contents:hist.slice(-12).map(x=>({role:x.role==='user'?'user':'model',parts:[{text:x.text}]})),generationConfig:{responseMimeType:'application/json'}});return d.candidates[0].content.parts[0].text}],
  ['Groq',k.groqKey,async()=>(await post('https://api.groq.com/openai/v1/chat/completions',{Authorization:'Bearer '+k.groqKey},{model:model('groq',k.groqModel,'llama-3.3-70b-versatile'),messages:msgs(sys),temperature:.7})).choices[0].message.content],
  ['OpenRouter',k.orKey,async()=>(await post('https://openrouter.ai/api/v1/chat/completions',{Authorization:'Bearer '+k.orKey},{model:model('openrouter',k.orModel,'meta-llama/llama-3.3-70b-instruct:free'),messages:msgs(sys),temperature:.7})).choices[0].message.content]];
 for(const[name,key,fn]of chain){if(!key)continue;try{const r=parse(await fn());return Object.assign(r,{by:name,ai:true})}catch(e){}}
 return Object.assign(offline(hist[hist.length-1].text),{by:tr('오프라인 채점','offline check'),ai:false})}
async function send(text){text=String(text||'').trim();if(!text)return;
 if(isQuiet()){setS('think');await new Promise(r=>setTimeout(r,1500));setS('idle');note(busy());return}
 const l=myLimit(),hasAI=!!(secret.geminiKey||secret.groqKey||secret.orKey);
 if(hasAI&&usedToday()>=l){note(tr(`오늘 AI 사용 한도(${l}회)를 다 썼어요. 오프라인 채점으로 계속하거나, 마스터에게 "AI 한도 설정"에서 늘려 달라고 하세요.`,`You've used today's AI limit (${l}). Continue with the offline check, or ask the master to raise it.`))}
 const nn=nickFrom(text);startTimer();hist.push({role:'user',text});lnAnswer(text);cap(callName(),text);renderTx();setS('think');
 let r;if(hasAI&&usedToday()<l){r=await ask();if(r.ai){countUse();renderQuota()}}else r=Object.assign(offline(text),{by:tr('오프라인 채점','offline check')});
 if(r.nickname&&!nn)setNick(r.nickname);if(nn&&!r.ai)r.reply=`Sure! I'll call you ${nn} from now on. `+r.reply;if(sceneK==='level'){r.better='';r.tip_ko=''}
 else if(r.better&&ZH){zhNote(text,r.better,r.tip_ko);setTimeout(renderLn,50)}
 else if(r.better&&window.LN){LN.addCorrection(text,r.better,r.tip_ko,'voice');setTimeout(renderLn,50)}
 hist.push({role:'coach',text:r.reply,better:r.better,tip:r.tip_ko,by:r.by});renderTx();levelCheck();
 cap(TT().n+' · '+r.by,r.reply);showFix({better:r.better,tip:r.tip_ko});
 speak(r.reply,()=>{if($('#hfBtn').getAttribute('aria-pressed')==='true'&&!micBlocked&&tick)listen()})}

/* ---- 음성 인식 ---- */
function openKb(msg){if(msg)note(msg);$('#kb').classList.add('on');$('#kbBtn').setAttribute('aria-pressed','true');$('#kbIn').focus()}
function listen(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR||micBlocked){openKb(tr('이 브라우저는 음성 인식을 지원하지 않아요. 크롬이나 엣지에서 열거나 자판으로 입력하세요.','This browser has no speech recognition. Use Chrome or Edge, or type instead.'));return}
 if(listening){rec&&rec.stop();return}
 try{speechSynthesis.cancel()}catch(e){}rec=new SR();rec.lang=ZH?'zh-CN':'en-US';rec.interimResults=true;let fin='';
 rec.onstart=()=>{listening=true;setS('listen');note('')};
 rec.onresult=e=>{let s='';for(const r of e.results){s+=r[0].transcript;if(r.isFinal)fin=s}cap(callName(),s)};
 rec.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){micBlocked=true;openKb(tr('마이크가 막혀 있어요. 주소창 왼쪽의 자물쇠 아이콘에서 마이크를 허용한 뒤 새로고침하세요. 지금은 자판으로 연습할 수 있어요.','The microphone is blocked. Allow it from the lock icon in the address bar and reload. You can type meanwhile.'))}};
 rec.onend=()=>{listening=false;if($('#call').dataset.s==='listen')setS('idle');if(fin)send(fin)};
 try{rec.start()}catch(e){openKb(tr('마이크를 시작하지 못했어요. 자판으로 입력하세요.','Could not start the microphone. Please type instead.'))}}

const hello=()=>ZH?`你好，${callName()}！我是${TT().n}老师。`:window.Occasion?Occasion.enHello(callName(),TT().n):`Hi ${callName()}, I'm ${TT().n}!`;
function greet(){if(live)live.stop();hist=[];qi=0;$('#fixes').innerHTML='';if(sceneK==='topic'||sceneK==='opic')pickTopic();if(!ZH&&window.LN&&LN.notes()){LN.addSession();if(curTopic&&(sceneK==='topic'||sceneK==='opic'))LN.addTopic(curTopic.en)}
 const g=reviewInfo()&&sceneK!=='level'?reviewGreet():sceneK==='opic'&&curTopic?`${hello()} Let's practise for the OPIc. Topic: ${curTopic.en}. Question 1. ${nextQ()}`:sceneK==='topic'&&curTopic?`${hello()} I picked a topic from your interests: ${curTopic.en}. ${nextQ()}`:ZH?`${hello()} 今天我们练习：${scene().ne.split(' ')[0]}。${nextQ()}`:`${hello()} Today: ${scene().ne}. ${nextQ()}`;renderTopic();hist.push({role:'coach',text:g,by:'coach'});cap(TT().n,g);renderTx();setS('idle');$('#appTeacher').textContent=TT().n;$('#promptBox').value=appPrompt()}
function report(){const me=hist.filter(m=>m.role==='user'),fx=hist.filter(m=>m.role==='coach'&&(m.better||m.tip));
 const words=me.reduce((a,m)=>a+m.text.split(/\s+/).filter(Boolean).length,0),dur=$('#timer').textContent,r=$('#report');r.classList.add('on');
 r.innerHTML=`<h3>${tr('오늘 연습 리포트','Today\'s practice report')} · ${esc(TT().n)} · ${esc(SN(scene()))}</h3>
 <div class="stats"><div><b>${me.length}</b><span>${tr('말한 문장','sentences')}</span></div><div><b>${words}</b><span>${tr('말한 단어','words')}</span></div><div><b>${esc(dur)}</b><span>${tr('연습 시간','time')}</span></div></div>
 ${fx.length?`<ul class="rl">${fx.map(m=>`<li>${m.better?`<b>${esc(m.better)}</b><br>`:''}<span class="small">${esc(m.tip||'')}</span></li>`).join('')}</ul>`:'<p class="small">'+tr('고칠 문장이 없었어요. 다음엔 더 긴 문장으로 도전해 보세요.','Nothing to fix. Try longer sentences next time.')+'</p>'}
 <div class="row"><button class="btn pri" id="again">${tr('같은 상황 다시','Same scenario again')}</button><button class="btn" id="copyRep">${tr('리포트 복사 (Daniel에게 공유)','Copy report (for Daniel)')}</button></div>`;
 $('#again').addEventListener('click',()=>{r.classList.remove('on');greet()});
 $('#copyRep').addEventListener('click',async e=>{const t=`[${loginId()}] ${TT().n} · ${scene().n} · ${dur} · ${me.length}문장\n`+fx.map(m=>'- '+(m.better||'')+' '+(m.tip||'')).join('\n');try{await navigator.clipboard.writeText(t);e.target.textContent=tr('복사했어요','Copied')}catch(x){e.target.textContent=tr('복사가 막혀 있어요','Copy blocked')}});
 r.scrollIntoView({behavior:'smooth',block:'start'})}

/* ---- 유료 구독 앱 음성 모드로 넘기기 ---- */
function liveSystemZh(){const t=TT(),s=scene();
 return COACH+'\n'+t.p+`\nThis is a live VOICE call in MANDARIN CHINESE. Always speak standard Mandarin (Putonghua) clearly and a little slowly. The learner wants to be called "${callName()}" — always address them by that name. Today's scenario: ${s.ne} (${s.de}).\nKeep every turn to 1-3 short sentences. When the learner makes a mistake, say "更自然的说法是：..." with the better sentence, then continue the conversation with one question. If the learner speaks Korean or English, tell them how to say it in Chinese and ask them to repeat.`+lnText()}
function appPrompt(){const t=TT(),s=scene();if(ZH)return COACH+'\n'+t.p+`\nSpeak standard Mandarin (Putonghua).\nToday's practice scenario: ${s.ne} (${s.de}).`+lnText()+`\nStart by greeting me in Chinese as ${t.n} and asking the first question. We will talk in voice mode, so keep every turn short.`;
 return COACH+'\n'+t.p+`\nSpeak with a natural ${t.lang==='en-GB'?'British':t.lang==='en-AU'?'Australian':t.lang==='en-CA'?'Canadian':'American'} accent.\nToday's practice scenario: ${s.ne} (${s.de}).`+topicSys()+lnText()+`\nStart by greeting me as ${t.n} and asking the first question. We will talk in voice mode, so keep every turn short.`}
const APPS={claude:{n:'Claude',url:q=>'https://claude.ai/new?q='+encodeURIComponent(q)},chatgpt:{n:'ChatGPT',url:q=>'https://chatgpt.com/?q='+encodeURIComponent(q)},gemini:{n:'Gemini',url:()=>'https://gemini.google.com/app'}};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-app]');if(!b)return;const a=APPS[b.dataset.app],p=appPrompt();let copied=false;
 try{await navigator.clipboard.writeText(p);copied=true}catch(x){}
 window.open(a.url(p),'_blank','noopener');
 $('#appMsg').textContent=lang==='en'?`Opened ${a.n}. ${copied?'The instructions are copied — paste and send them if the box is empty.':'Copy was blocked — copy them from "Show the full coaching instructions" below.'} Then press the app's voice button to practise with ${TT().n}. Pick a ${TT().g==='f'?'female':'male'} voice in the app's voice settings.`:`${a.n}을(를) 열었어요. ${copied?'코치 지침이 복사돼 있으니, 입력칸이 비어 있으면 붙여 넣어 보내세요.':'복사가 막혀서 아래 "코치 지침 전문"에서 직접 복사하세요.'} 보낸 뒤 앱의 음성 대화 단추를 누르면 ${TT().n} 선생님처럼 말로 연습할 수 있어요. 앱 목소리는 앱의 음성 설정에서 ${TT().g==='f'?'여자':'남자'} 목소리로 골라 두세요.`});

/* ---- 화상 모드: ChatGPT·Claude 음성 탭 소리 → 사진 입 움직임, 항상 위 선생님 창 ---- */
let unlink=null,linkedState='';
async function toggleLink(){const b=$('#linkBtn'),st=$('#linkState');
 if(unlink){unlink();return}
 if(!talker){st.textContent='선생님 사진이 아직 안 불러와졌어요. 잠시 뒤 다시 누르세요.';return}
 try{unlink=await linkTabAudio(talker,s=>{
   if(s==='ended'){unlink=null;b.setAttribute('aria-pressed','false');b.textContent='ChatGPT·Claude 음성 소리 연결';st.textContent='연결을 끊었어요.';setS('idle');return}
   if(s!==linkedState){linkedState=s;$('#call').dataset.s=s;$('#stateTx').textContent=s==='speak'?TT().n+' 선생님이 말하는 중 (연결된 음성)':'듣는 중 · 연결된 앱에 말하세요'}});
  b.setAttribute('aria-pressed','true');b.textContent='소리 연결 끊기';st.textContent='연결됐어요. 이제 "선생님 창 띄우기"를 누르고 ChatGPT·Claude 탭에서 말하세요.';
  try{speechSynthesis.cancel()}catch(e){}$('#hfBtn').setAttribute('aria-pressed','false');
 }catch(e){st.textContent=e&&e.message==='noaudio'?'소리가 공유되지 않았어요. 공유 창에서 탭을 고르고 "탭 오디오도 공유"를 켜 주세요.':e&&e.message==='unsupported'?'이 브라우저는 탭 소리 공유를 지원하지 않아요. 데스크톱 크롬·엣지를 써 주세요.':'공유를 취소했거나 막혔어요. 다시 눌러 주세요.'}}
async function togglePip(){const st=$('#linkState');
 try{await popOut($('#call'),{width:360,height:470,onClose:()=>{$('#pipBtn').setAttribute('aria-pressed','false')}});$('#pipBtn').setAttribute('aria-pressed','true')}
 catch(e){st.textContent=e&&e.message==='unsupported'?'이 브라우저는 "항상 위" 창을 지원하지 않아요 (크롬·엣지 116 이상). 대신 창 두 개를 나란히 놓고 쓰세요.':'창을 띄우지 못했어요. 다시 눌러 주세요.'}}

/* ---- 마스터: 선생님 사진 바꾸기 (사이트 저장소 voice-coach/teachers/ 에 저장 → 모두에게 반영) ---- */
const CODE_REPO=()=>(auth&&auth.repo)||'english-class-calendar';
const ghHdr=()=>({Accept:'application/vnd.github+json',Authorization:'Bearer '+auth.token});
async function ghSha(path){const r=await fetch(`https://api.github.com/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(CODE_REPO())}/contents/${path}?ref=${BRANCH}&t=${Date.now()}`,{headers:ghHdr(),cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw new Error('HTTP '+r.status);return (await r.json()).sha}
async function ghPutB64(path,b64,msg){const sha=await ghSha(path);const body={message:msg,content:b64,branch:BRANCH};if(sha)body.sha=sha;
 const r=await fetch(`https://api.github.com/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(CODE_REPO())}/contents/${path}`,{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},ghHdr()),body:JSON.stringify(body)});if(!r.ok)throw new Error('HTTP '+r.status)}
let pending=null;
function cropTo(im,S,zoom){const c=document.createElement('canvas');c.width=c.height=S;const w=im.naturalWidth,h=im.naturalHeight,side=Math.min(w,h)/zoom;
 const sx=(w-side)/2,sy=h>w?Math.max(0,Math.min(h-side,(h-side)*0.12)):(h-side)/2;c.getContext('2d').drawImage(im,sx,sy,side,side,0,0,S,S);return c}
function openPhotoEditor(file){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{pending={im,zoom:1};drawPreview();$('#photoDlg').hidden=false};im.src=fr.result};fr.readAsDataURL(file)}
function drawPreview(){if(!pending)return;const c=cropTo(pending.im,240,pending.zoom),p=$('#photoPrev');p.getContext('2d').clearRect(0,0,240,240);p.getContext('2d').drawImage(c,0,0);$('#photoWho').textContent=TT().n}
async function savePhoto(){if(!pending)return;const t=TT(),st=$('#photoSt'),big=cropTo(pending.im,480,pending.zoom),th=cropTo(pending.im,96,pending.zoom*1.45);
 const b64=c=>c.toDataURL('image/jpeg',.88).split(',')[1];st.textContent='저장 중…';$('#photoSave').disabled=true;
 try{await ghPutB64(`voice-coach/teachers/${t.k}.jpg`,b64(big),`Voice coach: new photo for ${t.n}`);
  await ghPutB64(`voice-coach/teachers/thumbs/${t.k}.jpg`,b64(th),`Voice coach: new thumbnail for ${t.n}`);
  const v=Date.now();await ghPutB64('voice-coach/teachers/version.json',btoa(JSON.stringify({v})),'Voice coach: photo version');
  fresh[t.k]=big.toDataURL('image/jpeg',.88);renderTeacher();
  st.textContent='저장했어요. 1~2분 뒤 모든 사람 화면에 바뀐 사진이 보여요 (코치 화면의 작은 사진은 최대 10분).';setTimeout(()=>{$('#photoDlg').hidden=true;st.textContent=''},3500)}
 catch(e){st.textContent='저장하지 못했어요 ('+(e.message||'오류')+'). 마스터 토큰에 english-class-calendar 쓰기 권한이 있는지 확인하세요.'}
 finally{$('#photoSave').disabled=false}}

/* ---- 실시간 음성 대화 (Gemini Live): 이 화면 안에서 말하고 듣기 + 글자 기록 ---- */
let live=null;
const liveLabel=()=>live?tr('■ 대화 끝내기','■ End conversation'):tr('▶ 실시간 음성 대화 시작','▶ Start live conversation');
function liveSystem(){if(ZH)return liveSystemZh();const t=TT(),s=scene(),acc=t.lang==='en-GB'?'British':t.lang==='en-AU'?'Australian':t.lang==='en-CA'?'Canadian':'American';
 return COACH+'\n'+t.p+`\nThis is a live VOICE call. Speak with a natural ${acc} accent${t.age?` — your voice and speaking style are those of ${t.age}: relaxed, friendly, upbeat`:''}. The learner wants to be called "${callName()}" — always address them by that name. If they ask to be called something else (e.g. "call me ..." / "...라고 불러줘"), confirm it warmly and use the new name from then on. Today's scenario: ${s.ne} (${s.de}).\nKeep every turn to 1-3 short sentences. When the learner makes a mistake, say "A more natural way is: ..." with the better sentence, then continue the conversation. Only use a few Korean words if the learner is clearly stuck.`+topicSys()+lnText()}
function liveMsg(role,text,final){if(final&&role==='user')nickFrom(text);const last=hist[hist.length-1];if(final)lnLive(role,text);if(final&&role!=='user')setTimeout(levelCheck,50);
 if(last&&last.role===role&&last.partial){last.text=text;last.partial=!final}else hist.push({role,text,partial:!final,by:'Gemini Live'});
 renderTx();if(role!=='user')cap(TT().n+' · Gemini Live',text);else cap(callName(),text)}
/* 폰에서 대화가 시작되면 선생님 화면만 한 화면에 꽉 차게 (⤢ 단추로 전체 보기) */
function setFocus(on){const was=document.body.classList.contains('focus');document.body.classList.toggle('focus',!!on);const f=$('#focusBtn');if(f)f.textContent=on?tr('⤢ 전체 보기','⤢ Full page'):tr('⛶ 집중 화면','⛶ Focus');if(on&&!was&&matchMedia('(max-width: 900px)').matches)window.scrollTo(0,0)}
document.addEventListener('click',e=>{if(e.target&&e.target.id==='focusBtn')setFocus(!document.body.classList.contains('focus'))});
async function toggleLive(){const b=$('#liveBtn');
 if(live){live.stop();return}
 if(isQuiet()){note(busy());return}
 const key=secret.geminiKey;
 if(!key){note(tr('실시간 대화는 Gemini 키가 필요해요. 마스터는 Edward English Coach → 설정에서 Gemini 키를 넣고 학생과 공유해 주세요.','Live conversation needs a Gemini key. The master can add it in Writing practice → 설정 and share it with students.'));return}
 const l=myLimit();if(usedToday()>=l){note(tr(`오늘 AI 사용 한도(${l}회)를 다 썼어요.`,`You've used today's AI limit (${l}).`));return}
 try{speechSynthesis.cancel()}catch(e){}
 b.disabled=true;b.textContent=tr('연결 중…','Connecting…');note('');startTimer();
 try{
  live=await LiveCoach.start({key,system:liveSystem(),greet:window.Occasion?Occasion.liveJoin(callName()):'',gender:TT().g,voiceName:TT().lv,voiceIndex:TEACHERS.filter(x=>x.g===TT().g).findIndex(x=>x.k===TT().k),
   onModel:m=>{$('#linkState').textContent=tr('실시간 연결됨 · ','Live · ')+m},
   onUser:(t,f)=>liveMsg('user',t,f),onTeacher:(t,f)=>liveMsg('coach',t,f),
   onLevel:fn=>{if(talker){let hold=0;talker.setLevelSource(fn,lv=>{if(lv>0.05)hold=performance.now();const s=performance.now()-hold<350?'speak':'listen';if($('#call').dataset.s!==s){$('#call').dataset.s=s;$('#stateTx').textContent=s==='speak'?tr(TT().n+' 선생님이 말하는 중',TT().n+' is speaking'):tr('듣는 중 · 편하게 말하세요 (말을 끊어도 돼요)','Listening · speak freely (you can interrupt)')}})}},
   onError:msg=>note(msg),
   onEnd:()=>{live=null;setFocus(false);if(talker)talker.setLevelSource(null);b.setAttribute('aria-pressed','false');b.textContent=liveLabel();setS('idle');$('#linkState').textContent=tr('실시간 대화를 끝냈어요.','Live conversation ended.')}});
  countUse();renderQuota();
  setFocus(true);b.setAttribute('aria-pressed','true');b.textContent=tr('■ 대화 끝내기','■ End conversation');$('#voiceWarn').style.display='none';
  $('#tx').classList.add('on');$('#txBtn').setAttribute('aria-pressed','true');$('#hfBtn').setAttribute('aria-pressed','false');
  if(hist.length===1&&hist[0].role==='coach')hist=[];renderTx();setS('listen');
 }catch(e){live=null;const m=String(e&&e.message||'');
  note(m==='mic'?tr('마이크를 쓸 수 없어요. 주소창 왼쪽 자물쇠에서 마이크를 허용한 뒤 다시 누르세요.','Microphone not available. Allow it from the lock icon in the address bar and try again.'):tr('Gemini 실시간 음성에 연결하지 못했어요 ('+m+'). Gemini 키가 맞는지, 무료 한도가 남았는지 확인하세요. 입력칸으로는 계속 연습할 수 있어요.','Could not connect to Gemini Live ('+m+'). Check the Gemini key and its free quota. You can keep practising by typing.'));
  b.textContent=liveLabel()}
 finally{b.disabled=false}}

/* ---- 화면 단계: 선생님 고르기 ↔ 한 선생님과 대화 ---- */
const COACH_URL=window.__COACH_URL||'../coach.html?embed=1';
function setMode(m){if(ZH)m='talk';const w=m==='write';$('#mTalk').setAttribute('aria-selected',!w);$('#mWrite').setAttribute('aria-selected',w);
 $('#talkBox').hidden=w;$('#writePane').hidden=!w;$('#session').classList.toggle('writing',w);
 $('#chatHint').textContent=w?tr(`채점하면 ${TT().n} 선생님이 결과를 말해 줘요`,`${TT().n} reacts when you check an answer`):tr('말한 내용이 글자로 남아요','What you say is kept as text');
 if(w){const f=$('#coachFrame');if(!f.src)f.src=COACH_URL}
 store.set('mode',m)}
/* 글쓰기 훈련(코치) → 선생님 반응: 실시간 대화 중이면 Gemini가 자연스럽게, 아니면 선생님 목소리로 읽기 */
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||!e.data||e.data.type!=='coach-event')return;const d=e.data,t=TT();
 if(d.kind==='drill-ask'){
  const say="Here's your next sentence. Take your time and try using \""+String(d.right||'')+"\".";
  cap(t.n,say);if(live&&live.sendText)live.sendText('(The learner started a written translation drill. Target expression: "'+d.right+'". Encourage them in ONE short sentence. Do not give the answer.)');else speak(say);
 }else if(d.kind==='drill-graded'){
  if(window.praiseWriting)praiseWriting(lang,t.k);
  const fixed=d.corrected&&d.corrected.trim()&&d.corrected.trim().toLowerCase()!==String(d.answer||'').trim().toLowerCase()?d.corrected:'';
  const say=d.pass?('Nice work! '+(fixed?'Just one small touch: '+fixed:'That sounds natural.')+' A model answer is: '+d.model):('Almost there. '+(fixed?'A more natural way is: '+fixed+'. ':'')+'Try this model: '+d.model);
  cap(t.n,say);
  hist.push({role:'user',text:'✍ '+d.answer});hist.push({role:'coach',text:say,better:fixed,tip:d.why,by:'글쓰기 훈련'});renderTx();
  if(live&&live.sendText)live.sendText('(The learner just wrote: "'+d.answer+'". Result: '+(d.pass?'PASS':'NEEDS PRACTICE')+'. Corrected: "'+(fixed||d.answer)+'". Model answer: "'+d.model+'". Give short spoken feedback: praise or correct, then have them say the model sentence out loud once.)');
  else speak(say);
 }
});
function showSession(){$('#picker').hidden=true;$('#session').hidden=false;$('#subline').textContent=tr('선생님 얼굴이나 ▶ 단추를 누르면 대화가 시작돼요. 말한 내용은 대화창에 글자로 남아요.','Tap the teacher or ▶ to start talking. Everything you say is kept as text in the chat.');window.scrollTo({top:0})}
function showPicker(){if(live)live.stop();try{speechSynthesis.cancel()}catch(e){}$('#session').hidden=true;$('#picker').hidden=false;$('#subline').textContent=tr('오늘 함께할 선생님을 고르세요.','Choose your teacher for today.');renderTeacher()}

function setLang(l){lang=l==='en'?'en':'ko';try{localStorage.setItem(LANGKEY,lang)}catch(e){}
 applyLang();renderTeacher();renderWho();renderScenes();setS($('#call').dataset.s||'idle');$('#liveBtn').textContent=liveLabel();
 setMode($('#writePane').hidden?'talk':'write');if(typeof applySubs==='function')applySubs();
 if(!$('#session').hidden)showSession();else $('#subline').textContent=tr('오늘 함께할 선생님을 고르세요.','Choose your teacher for today.');renderVoiceSel();voiceCheck()}

/* ---- 시작 ---- */
if(!loggedIn()){$('#locked').hidden=false;return}
$('#app').hidden=false;
$('#teachers').addEventListener('click',e=>{const b=e.target.closest('.tc');if(!b)return;teacherK=b.dataset.k;store.set('teacher',teacherK);logPick(teacherK);renderTeacher();renderVoiceSel();showSession();greet();speak(hist[0].text)});
$('#changeT').addEventListener('click',showPicker);
$('#mTalk').addEventListener('click',()=>setMode('talk'));
/* 자막(대화 글자) 보기·숨기기 — 기기마다 기억 */
let subsOn=store.get('subs',true)!==false;
function applySubs(){$('#session').classList.toggle('nosubs',!subsOn);const b=$('#subsBtn');b.setAttribute('aria-pressed',subsOn);
 b.textContent=subsOn?tr('🙈 자막 숨기기','🙈 Hide text'):tr('👁 자막 보기','👁 Show text');
 $('#subsOff').innerHTML=tr('<b>자막을 숨겼어요</b>선생님 목소리에만 집중해 보세요. 대화는 계속 기록되고, 「👁 자막 보기」를 누르면 다시 보여요.','<b>Text is hidden</b>Focus on the teacher’s voice. The conversation is still recorded — press “👁 Show text” to see it again.');
 if(subsOn){const tx=$('#tx');tx.scrollTop=tx.scrollHeight}}
$('#subsBtn').addEventListener('click',()=>{subsOn=!subsOn;store.set('subs',subsOn);applySubs()});
applySubs();
$('#mWrite').addEventListener('click',()=>setMode('write'));
$('#scenes').addEventListener('click',e=>{if(e.target.closest('#intBtn')){openInt();return}const b=e.target.closest('.sc');if(!b||!b.dataset.k)return;sceneK=b.dataset.k;renderScenes();greet()});
document.addEventListener('click',e=>{if(e.target.closest('#topicNext')){greet();speak(hist[0].text)}});
$('#orb').addEventListener('click',()=>{if(live||secret.geminiKey){toggleLive();return}if($('#call').dataset.s==='speak'){try{speechSynthesis.cancel()}catch(x){}setS('idle');return}startTimer();listen()});
$('#liveBtn').addEventListener('click',toggleLive);
$('#kb').addEventListener('submit',e=>{e.preventDefault();const v=$('#kbIn').value;$('#kbIn').value='';send(v)});
const tog=(b,f)=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',on);f&&f(on)};
$('#kbBtn').addEventListener('click',e=>tog(e.currentTarget,on=>{$('#kb').classList.toggle('on',on);if(on)$('#kbIn').focus()}));
$('#txBtn').addEventListener('click',e=>tog(e.currentTarget,on=>$('#tx').classList.toggle('on',on)));
$('#hfBtn').addEventListener('click',e=>tog(e.currentTarget));
$('#spdBtn').addEventListener('click',e=>{rate=RATES[(RATES.indexOf(rate)+1)%RATES.length];e.currentTarget.textContent=(rate===1?'1.0':String(rate))+'×'});
$('#endBtn').addEventListener('click',()=>{if(live)live.stop();try{rec&&rec.stop();speechSynthesis.cancel()}catch(x){}clearInterval(tick);tick=null;pracStop();setS('idle');report()});
$('#linkBtn').addEventListener('click',toggleLink);
$('#tname').addEventListener('click',e=>{if(e.target.id==='photoBtn'&&isMaster())$('#photoIn').click()});
$('#photoIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f&&isMaster())openPhotoEditor(f)});
$('#photoZoom').addEventListener('input',e=>{if(pending){pending.zoom=+e.target.value;drawPreview()}});
$('#photoCancel').addEventListener('click',()=>{pending=null;$('#photoDlg').hidden=true});
$('#photoSave').addEventListener('click',savePhoto);
$('#pipBtn').addEventListener('click',togglePip);
$('#voiceSel').addEventListener('change',e=>store.set('voice_'+TT().k,e.target.value));
$('#voiceTest').addEventListener('click',()=>speak(ZH?`你好，我是${TT().n}老师。我们一起练习中文吧！`:`Hi, I'm ${TT().n}. Let's talk about your LPDDR5X customer meeting.`));
(function(){const h=$('.hdr-r');if(!h)return;const d=document.createElement('div');d.className='lang study';d.setAttribute('role','group');d.setAttribute('aria-label','Study language');
 d.innerHTML='<button type="button" data-study="en">🇺🇸 English</button><button type="button" data-study="zh">🇨🇳 中文</button>';h.insertBefore(d,h.firstChild);
 d.querySelectorAll('[data-study]').forEach(b=>{b.classList.toggle('on',b.dataset.study===SL);b.addEventListener('click',()=>{if(b.dataset.study!==SL)setStudy(b.dataset.study)})});
 if(ZH){$('#mWrite').hidden=true;document.body.classList.add('zh')}})();
applyLang();document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang)));
$('#liveBtn').textContent=liveLabel();
renderTeacher();renderWho();renderScenes();greet();probeRepo();
showSession();   // 바로 선생님 화면으로 (처음엔 Emma, 그다음엔 마지막 선생님) — 선생님 바꾸기로 고르기 화면
try{speechSynthesis.onvoiceschanged=voiceCheck;setTimeout(voiceCheck,600)}catch(e){}
loadShared();loadLimits();loadProfiles();lnInit();

/* ---- 관심사 고르기 창 ---- */
const b64enc=x=>btoa(unescape(encodeURIComponent(x)));
async function ghPutJSON(repo,path,fn,msg,retry){
 const url=`https://api.github.com/repos/${encodeURIComponent(auth.owner)}/${encodeURIComponent(repo)}/contents/${path}`,H={Accept:"application/vnd.github+json",Authorization:"Bearer "+auth.token};
 const g=await fetch(url+"?ref="+BRANCH+"&t="+Date.now(),{headers:H,cache:"no-store"});let data=null,sha;
 if(g.ok){const j=await g.json();sha=j.sha;data=JSON.parse(b64dec(j.content))}else if(g.status!==404)throw new Error("HTTP "+g.status);
 const next=fn(data);const r=await fetch(url,{method:"PUT",headers:Object.assign({"Content-Type":"application/json"},H),body:JSON.stringify(Object.assign({message:msg,content:b64enc(JSON.stringify(next,null,1)),branch:BRANCH},sha?{sha}:{}))});
 if((r.status===409||r.status===422)&&!retry)return ghPutJSON(repo,path,fn,msg,true);if(!r.ok)throw new Error("HTTP "+r.status);return next}
async function loadProfiles(){
 if(loggedIn()&&!window.__VC_DEMO_AUTH){try{const d=await ghGetJSON(SHARE_REPO,PROF_PATH);profiles=(d&&d.users)||{}}catch(e){}}
 profLoaded=true;const was=sceneK;sceneK=defaultScene();renderScenes();if(was!==sceneK)greet();
 if(isSub()&&!myProf()&&!ZH)openInt(true)}
async function openInt(first){intWho=myKey();const p=myProf()||{};intDraft={track:p.track||'general',level:p.level||'IM2',interests:[...(p.interests||[])],opic:[...(p.opic&&p.opic.length?p.opic:OPIC_DEF)]};
 $('#intTitle').textContent=first?tr('처음 오셨네요! 관심사를 골라 주세요','Welcome! Pick your interests'):tr('🎯 내 관심사 · 연습 방식','🎯 My interests · practice type');
 $('#intLead').textContent=tr('고른 관심사 중에서 AI 선생님이 매번 주제를 골라 질문해요. 언제든 바꿀 수 있어요.','Your AI teacher picks a topic from these each time. You can change them any time.');
 $('#intWhoL').hidden=!isMaster();if(isMaster()){let ids=[];try{const u=await ghGetJSON(ACCESS_REPO,'users.json');ids=((u&&u.users)||[]).map(x=>x.id)}catch(e){}
  $('#intWho').innerHTML=['master',...ids].map(id=>`<option value="${esc(id)}">${id==='master'?tr('나 (마스터)','Me (master)'):esc(id)}</option>`).join('')}
 $('#intSt').textContent='';renderInt();$('#intDlg').hidden=false}
function renderInt(){const d=intDraft,op=d.track==='opic';
 $('#intTrack').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===d.track));
 $('#intTrack').querySelector('[data-v=general]').textContent=tr('💬 일반 회화','💬 Conversation');$('#intTrack').querySelector('[data-v=opic]').textContent=tr('🎓 OPIc 시험 준비','🎓 OPIc exam prep');
 $('#intLvL').hidden=!op;$('#intLvT').textContent=tr('OPIc 목표 등급','OPIc target level');$('#intLv').innerHTML=OP().levels.map(l=>`<option ${l===d.level?'selected':''}>${l}</option>`).join('');
 $('#intChipsT').textContent=op?tr('OPIc 설문(Background Survey)에서 고를 주제 — 돌발 주제·롤플레이는 AI 선생님이 섞어서 내요','Survey topics you choose — the teacher also mixes in unexpected topics and role-plays'):tr('관심사 (여러 개 고르세요)','Interests (choose several)');
 const list=op?OP().survey:IL(),sel=op?d.opic:d.interests;
 $('#intChips').innerHTML=list.map(x=>`<button type="button" class="chip" data-k="${x.k}" aria-pressed="${sel.includes(x.k)}">${esc(TN(x))}</button>`).join('');
 $('#intSave').textContent=tr('저장하고 시작','Save and start');$('#intCancel').textContent=tr('닫기','Close');$('#intWhoT').textContent=tr('계정','Account')}
$('#intTrack').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;intDraft.track=b.dataset.v;renderInt()});
$('#intChips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const a=intDraft.track==='opic'?intDraft.opic:intDraft.interests,i=a.indexOf(b.dataset.k);if(i>=0)a.splice(i,1);else a.push(b.dataset.k);b.setAttribute('aria-pressed',i<0)});
$('#intLv').addEventListener('change',e=>intDraft.level=e.target.value);
$('#intWho').addEventListener('change',e=>{intWho=e.target.value;const p=profOf(intWho)||{};intDraft={track:p.track||'general',level:p.level||'IM2',interests:[...(p.interests||[])],opic:[...(p.opic&&p.opic.length?p.opic:OPIC_DEF)]};renderInt()});
$('#intCancel').addEventListener('click',()=>{$('#intDlg').hidden=true});
$('#intSave').addEventListener('click',async()=>{const d=intDraft;if(d.track==='opic'?!d.opic.length:!d.interests.length){$('#intSt').textContent=tr('하나 이상 골라 주세요.','Pick at least one.');return}
 const rec={track:d.track,level:d.level,interests:d.interests,opic:d.opic,updatedAt:new Date().toISOString(),by:loginId()};
 profiles[intWho]=rec;store.set('prof_'+intWho,rec);$('#intSt').textContent=tr('저장 중…','Saving…');
 let ok=true;try{if(window.__VC_DEMO_AUTH)throw new Error('demo');await ghPutJSON(SHARE_REPO,PROF_PATH,x=>{const o=x&&x.users?x:{users:{}};o.users[intWho]=rec;return o},`Coach interests: ${intWho} by ${loginId()}`)}catch(e){ok=false}
 $('#intDlg').hidden=true;if(intWho===myKey()){sceneK=defaultScene();renderScenes();greet()}
 note(ok?'':tr('관심사를 이 기기에만 저장했어요 (저장소에 올리지 못했어요).','Saved on this device only (could not upload).'))});
/* ---- 📏 레벨 테스트: 답 5개 → 예상 레벨 (OPIc 등급 기준) → english-class-share/profiles.json ---- */
const LV=["IL","IM1","IM2","IM3","IH","AL"];
function estimateLevel(ans){const w=ans.map(a=>a.trim().split(/\s+/).filter(Boolean).length),avg=w.reduce((a,b)=>a+b,0)/Math.max(1,w.length);
 let i=avg<8?0:avg<15?1:avg<25?2:avg<40?3:avg<60?4:5;const all=ans.join(' ').toLowerCase();
 const con=new Set((all.match(/\b(because|so|but|however|although|when|if|which|while|then|also|actually)\b/g)||[]));if(con.size>=5)i++;
 if(ans[2]&&!/\b(\w+ed|was|were|went|did|had|saw|made|got|took|came|ate|met)\b/i.test(ans[2]))i--;
 i=Math.max(0,Math.min(5,i));return {lv:LV[i],avg:Math.round(avg)}}
async function levelCheck(){if(sceneK!=='level'||levelDone)return;const ans=hist.filter(h=>h.role==='user'&&!h.partial).map(h=>h.text);if(ans.length<5)return;
 levelDone=true;const r=estimateLevel(ans.slice(0,5)),at=new Date(Date.now()+9*3600e3).toISOString().slice(0,16).replace('T',' ');
 const msg=tr(`📏 레벨 테스트 끝! 예상 레벨은 ${r.lv} 이에요 (답 평균 ${r.avg}단어). AI 예상치라서, 인터뷰에서 선생님이 다시 확인해요.`,`📏 Level test finished! Estimated level: ${r.lv} (about ${r.avg} words per answer). It's an AI estimate — your teacher will confirm it in the interview.`);
 hist.push({role:'coach',text:msg,by:'level'});renderTx();note(msg);if(window.LN)LN.addLevel(r.lv,r.avg);
 if(!isSub()||window.__VC_DEMO_AUTH)return;
 try{await ghPutJSON(SHARE_REPO,"profiles.json",x=>{const o=x&&x.users?x:{users:{}};const id=loginId().toLowerCase();const p=o.users[id]||{};p.ai=Object.assign({},p.ai||{},{done:{lv:r.lv,avg:r.avg,at}});o.users[id]=p;return o},`Level test: ${loginId()} ${r.lv}`);
  note(msg+' '+tr('결과를 저장했어요. 달력으로 돌아가면 보여요.','Saved — you will see it back on the calendar.'))}catch(e){note(msg+' '+tr('(결과 저장 실패: ','(Could not save: ')+e.message+')')}}

/* ---- 📒 학습 노트: 반복 실수·습관을 모아 다음 연습에 반영 (learn.js · 암호화) ---- */
function lnText(){if(ZH){const m=store.get('notes',[]).slice(0,5);return m.length?`\nThe learner's recent Chinese mistakes (help them avoid these): `+m.map(x=>`"${x.w}" → "${x.r}"`).join('; '):''}return window.LN&&LN.notes()&&sceneK!=='level'?LN.promptText():''}
var lnLastUser='';
function zhNote(w,r,t){if(!w||!r)return;const L=store.get('notes',[]),i=L.findIndex(x=>x.w===w);if(i>=0){L[i].n++;L.unshift(L.splice(i,1)[0])}else L.unshift({w:String(w).slice(0,100),r:String(r).slice(0,140),t:String(t||'').slice(0,140),n:1});store.set('notes',L.slice(0,60))}
function lnAnswer(text){lnLastUser=text;if(ZH)return;if(window.LN&&LN.notes()){LN.addAnswer(text);setTimeout(renderLn,50)}}
function lnLive(role,text){if(ZH){if(role==='user'){lnLastUser=text;return}const z=String(text).match(/更自然的说法是[:：]\s*["“]?([^"”。！？!?]+)/);if(z&&lnLastUser)zhNote(lnLastUser,z[1].trim(),'');return}if(!window.LN||!LN.notes())return;if(role==='user'){lnAnswer(text);return}
 const m=String(text).match(/more natural way is:?\s*["“]?([^"”]+?)["”]?(?:[.!?](?:\s|$)|$)/i);if(m&&lnLastUser&&sceneK!=='level')LN.addCorrection(lnLastUser,m[1].trim(),'','voice-live')}
async function lnInit(){if(!window.LN||!isSub()||window.__VC_DEMO_AUTH){renderLn();return}if(LN.hasKey()){try{await LN.load()}catch(e){}}renderLn()}
function renderLn(){const box=$('#lnBox');if(!box)return;
 if(ZH){const L=store.get('notes',[]);box.innerHTML=`<p class="small">${tr('🇨🇳 중국어 학습 노트는 영어와 따로, 이 기기에만 저장돼요. AI 선생님이 다음 연습에 반영해요.','🇨🇳 Chinese notes are kept separately from English, on this device only. Your AI teacher uses them next time.')}</p>`+(L.length?`<ul class="lnlist">${L.slice(0,8).map(m=>`<li><s>${esc(m.w)}</s> → <b>${esc(m.r)}</b> <span class="small">${m.n}× ${esc(m.t||'')}</span></li>`).join('')}</ul>`:`<p class="small">${tr('아직 모인 실수가 없어요.','No mistakes collected yet.')}</p>`);return}
 if(!window.LN||!isSub()){box.innerHTML=`<p class="small">${tr('학습 노트는 학생·선생님 아이디로 로그인하면 쓸 수 있어요.','Learning notes are for student and teacher accounts.')}</p>`;return}
 const n=LN.notes();
 if(!n){box.innerHTML=`<p class="small">🔒 ${tr('학습 노트가 잠겨 있어요. 비밀번호를 한 번 넣으면 이 기기에서 켜져요. (노트는 암호화돼서 나와 마스터만 볼 수 있어요)','Your learning notes are locked. Enter your password once to turn them on for this device. (Encrypted — only you and the master can read them.)')}</p>
  <div class="row"><input type="password" id="lnPw" placeholder="${tr('비밀번호','Password')}" autocomplete="current-password" style="max-width:220px"><button class="btn" id="lnOpen" type="button">${tr('열기','Unlock')}</button><span class="small" id="lnSt"></span></div>`;
  $('#lnOpen').onclick=async()=>{const pw=$('#lnPw').value;$('#lnSt').textContent='…';try{if(!(await LN.verifyUserPw(loginId(),pw))){$('#lnSt').textContent=tr('비밀번호가 맞지 않아요','Wrong password');return}await LN.unlockWithPw(loginId(),pw);await LN.load();renderLn()}catch(e){$('#lnSt').textContent=e.message}};return}
 const h=n.habits,avg=h.answers?Math.round(h.words/h.answers):0,top=n.mistakes.slice(0,5),lv=n.levels[n.levels.length-1];
 box.innerHTML=`<p class="small">${tr('AI 선생님이 아래 내용을 기억하고 다음 연습에 반영해요. 암호화돼서 나와 마스터만 볼 수 있어요.','Your AI teacher uses these notes in your next sessions. Encrypted — only you and the master can read them.')}</p>
  ${top.length?`<ul class="lnlist">${top.map(m=>`<li><s>${esc(m.w)}</s> → <b>${esc(m.r)}</b> <span class="small">${m.n}×</span></li>`).join('')}</ul>`:`<p class="small">${tr('아직 모인 실수가 없어요. 연습하면 여기에 쌓여요.','No mistakes collected yet.')}</p>`}
  <p class="small">${tr(`답 ${h.answers}번 · 평균 ${avg}단어 · 짧은 답 ${h.short}번`,`${h.answers} answers · ${avg} words on average · ${h.short} short answers`)}${lv?` · ${tr('레벨','level')} ${esc(lv.lv)}`:''}</p>
  <div class="row"><button class="btn" id="lnMd" type="button">📥 ${tr('내 학습 노트 내려받기 (md)','Download my notes (md)')}</button></div>`;
 $('#lnMd').onclick=()=>LN.download(`learning-notes-${loginId()}.md`,LN.toMd(n,loginId(),auth.name))}
setInterval(()=>{if(window.LN&&LN.notes()&&$('#lnBox')&&$('#lnBox').closest('details')&&$('#lnBox').closest('details').open)renderLn()},15000);


/* ---- 동영상 선생님 카드 위 자막: 최근 대화가 아래에 쌓이고, 위로 끌거나 스크롤하면 지난 대화 ---- */
function renderVcap(){const box=$('#vcap');if(!box||!$('#call').classList.contains('vid'))return;
 box.innerHTML=hist.slice(-16).map(m=>{const u=m.role==='user',lab=`<b>${u?esc(tr('나','Me')):esc(TT().n)}</b>`;
  if(u)return `<div class="ln u${m.partial?' pt':''}">${lab}${esc(m.text)}</div>`;
  let i=0;const ws=String(m.text).split(/(\s+)/).map(w=>{const st=i;i+=w.length;return /^\s+$/.test(w)?w:`<span class="w" data-s="${st}">${esc(w)}</span>`}).join('');
  return `<div class="ln t" data-txt="${esc(m.text)}">${lab}${ws}</div>`}).join('');
 const ls=box.querySelectorAll('.ln');ls.forEach((l,k)=>{if(k<ls.length-2)l.classList.add('old')});
 hiliteVcap();vcapEnd()}
/* 지금 읽는 단어까지 밝게 + 자막이 그 위치를 따라감. 손으로 끌면 지난 대화, 손을 떼면 1초 뒤 다시 읽는 곳으로 */
function hiliteVcap(){const box=$('#vcap');if(!box)return;vcapAt=null;box.querySelectorAll('.ln.t').forEach(l=>{const now=spk.t&&l.getAttribute('data-txt')===spk.t;
  l.querySelectorAll('.w').forEach(w=>{const d=!!now&&+w.dataset.s>=spk.ci;w.classList.toggle('dim',d);if(now&&!d)vcapAt=w})});vcapEnd(true)}
function vcapEnd(smooth){const box=$('#vcap');if(!box)return;if(vcapHold){$('#vlatest').classList.add('show');return}
 const top=spk.t&&vcapAt?Math.max(0,vcapAt.offsetTop-box.clientHeight*0.4):box.scrollHeight;
 if(Math.abs(box.scrollTop-top)>4)box.scrollTo({top,behavior:smooth?'smooth':'auto'})}
function applyVcap(){$('#call').classList.toggle('vcapoff',!vcapOn);$('#vcapT').textContent=vcapOn?tr('자막 끄기','Captions off'):tr('자막 켜기','Captions on');$('#vcapT').setAttribute('aria-pressed',vcapOn);if(vcapOn)renderVcap()}
(function(){const box=$('#vcap');if(!box)return;
 const hold=()=>{vcapHold=true;clearTimeout(vcapHoldT)},release=ms=>{clearTimeout(vcapHoldT);vcapHoldT=setTimeout(()=>{vcapHold=false;$('#vlatest').classList.remove('show');vcapEnd(true)},ms)};
 box.addEventListener('touchstart',hold,{passive:true});box.addEventListener('pointerdown',hold);
 ['touchend','touchcancel','pointerup','pointercancel'].forEach(ev=>box.addEventListener(ev,()=>release(1200),{passive:true}));
 box.addEventListener('wheel',()=>{hold();release(1500)},{passive:true});
 box.addEventListener('scroll',()=>{if(vcapHold)$('#vlatest').classList.add('show')},{passive:true});
 $('#vlatest').addEventListener('click',e=>{e.stopPropagation();vcapHold=false;$('#vlatest').classList.remove('show');vcapEnd(true)});
 let dy=null,st=0;box.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dy=e.clientY;st=box.scrollTop;box.classList.add('drag');box.setPointerCapture(e.pointerId)});
 box.addEventListener('pointermove',e=>{if(dy!==null)box.scrollTop=st-(e.clientY-dy)});
 const up=()=>{dy=null;box.classList.remove('drag')};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
 $('#vcapT').addEventListener('click',e=>{e.stopPropagation();vcapOn=!vcapOn;store.set('vcap',vcapOn);applyVcap()});
 applyVcap()})();

/* 전체 보기·시간 단추를 영상 안 오른쪽 위로 (Biology·DRAM과 같게) */
(function(){const av=$('#avwrap'),fb=$('#focusBtn'),tm=$('#timer'),vt=$('#vcapT');
 if(av&&fb&&tm){const b=document.createElement('div');b.className='vtr';b.appendChild(fb);b.appendChild(tm);av.appendChild(b)}
 if(av&&vt){const b=document.createElement('div');b.className='vtl';av.appendChild(b);b.appendChild(vt)}})();

/* ---- 🏷 호칭(닉네임): 사용자가 정한 이름으로 부르기 — 칩에서 직접 정하거나, 말·채팅으로 "Call me ..." / "...라고 불러줘" ---- */
var nick;
function callName(){if(nick===undefined)nick=store.get('nick_'+myKey(),'');return nick||(isMaster()?'Edward':loginId())}
function cleanNick(n){n=String(n||'').replace(/["“”'‘’<>]/g,'').replace(/\s+/g,' ').trim().replace(/[.!?,~]+$/,'').trim();return n.length>=1&&n.length<=20?n:''}
function nickFrom(t){t=String(t||'');let m=t.match(/\b(?:please\s+)?(?:you\s+can\s+|just\s+)?call\s+me\s+([A-Za-z][A-Za-z0-9'\- ]{0,19}?)(?=\s*(?:[.!?,]|$|\s+(?:from now|instead|please|okay|ok)\b))/i)
  ||t.match(/\bmy\s+nick\s*name\s+is\s+([A-Za-z][A-Za-z0-9'\- ]{0,19}?)(?=\s*(?:[.!?,]|$))/i)
  ||t.match(/(?:^|\s)([가-힣A-Za-z0-9]{1,12}?)(?:이)?라고\s*(?:불러|해\s*줘|해줘|불러줘|불러\s*줘|불러\s*주세요)/)
  ||t.match(/(?:닉네임|호칭|별명)(?:은|는|을|를)?\s*['"“]?([가-힣A-Za-z0-9 ]{1,12}?)['"”]?\s*(?:으로|로|이야|야|입니다|예요|이에요)/);
  const n=m?cleanNick(m[1]):'';if(n&&n.toLowerCase()!==callName().toLowerCase()){setNick(n);return n}return ''}
async function setNick(n){n=cleanNick(n);nick=n;store.set('nick_'+myKey(),n);renderNick();renderTx();
  note(n?tr(`이제 "${n}"(으)로 부를게요.`,`I'll call you "${n}" from now on.`):tr('호칭을 지웠어요. 아이디로 부를게요.','Nickname cleared.'));setTimeout(()=>note(''),3500);
  if(!loggedIn()||window.__VC_DEMO_AUTH)return;
  try{await ghPutJSON(SHARE_REPO,"nicknames.json",x=>{const o=x&&x.users?x:{users:{}};const id=myKey();if(n)o.users[id]=n;else delete o.users[id];return o},`Nickname: ${myKey()}`)}catch(e){}}
function renderNick(){const b=$('#nickBtn');if(!b)return;b.innerHTML=`🏷 ${esc(tr('호칭','Call me'))}: <b>${esc(callName())}</b> ✏️`}
(async function(){const q=$('#quota');if(!q)return;const w=document.createElement('span');w.className='nickw';
 w.innerHTML='<button type="button" class="nickbtn" id="nickBtn"></button><span class="nicked" id="nickEd" hidden><input id="nickIn" maxlength="20" autocomplete="off"><button type="button" id="nickOk">'+tr('저장','Save')+'</button><button type="button" id="nickX" aria-label="취소">✕</button></span>';
 q.parentNode.insertBefore(w,q);renderNick();
 const open=()=>{$('#nickBtn').hidden=true;$('#nickEd').hidden=false;const i=$('#nickIn');i.value=callName()===nick?nick:'';i.placeholder=tr('불러 줄 이름 (예: Ed, 근호)','Name to be called (e.g. Ed)');i.focus()},
   close=()=>{$('#nickEd').hidden=true;$('#nickBtn').hidden=false},
   save=()=>{const v=$('#nickIn').value;close();setNick(v)};
 $('#nickBtn').onclick=open;$('#nickOk').onclick=save;$('#nickX').onclick=close;
 $('#nickIn').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();save()}if(e.key==='Escape')close()});
 if(loggedIn()&&!window.__VC_DEMO_AUTH){try{const d=await ghGetJSON(SHARE_REPO,"nicknames.json");const p=d&&d.users?d.users[myKey()]:undefined;if(typeof p==='string'&&p!==callName()){nick=cleanNick(p);store.set('nick_'+myKey(),nick);renderNick();
   const h0=hist[0];if(h0&&h0.role==='coach'&&hist.length===1){h0.text=h0.text.replace(/^Hi [^,]+,/,`Hi ${callName()},`);renderTx()}}}catch(e){}}})();

/* ---- 🏆 코치 인기순 · 🎙 연습 시간 기록 · 📝 복습 모드 (수업 달력 Version 2 와 연결) ----
   coach-picks.json {log:[["YYYY-MM-DD","아이디","코치"],...]} 최근 30일 · 같은 사람·같은 날·같은 코치는 1번
   practice.json    {users:{아이디:{"YYYY-MM-DD":분}}} */
var PICKS=[],PRAC_T=null,PRAC_N=0;
function coachRank(){const since=new Date(Date.now()-30*864e5).toISOString().slice(0,10),seen={},sc={};
 (PICKS||[]).forEach(r=>{if(!Array.isArray(r)||r[0]<since)return;const k=r.join('|');if(seen[k])return;seen[k]=1;sc[r[2]]=(sc[r[2]]||0)+1});
 const V=TEACHERS.filter(x=>VIDEO[x.k]),has=Object.keys(sc).some(k=>VIDEO[k]);
 if(!coachRank.seed)coachRank.seed=Math.random();const rnd=k=>{let h=0;for(const c of k+coachRank.seed)h=(h*31+c.charCodeAt(0))|0;return(h>>>0)/4294967296};
 const R=V.slice().sort((a,b)=>has?((sc[b.k]||0)-(sc[a.k]||0))||(rnd(a.k)-rnd(b.k)):rnd(a.k)-rnd(b.k));return{R,sc,has}}
async function logPick(k){if(ZH||!VIDEO[k]||!loggedIn()||window.__VC_DEMO_AUTH)return;const row=[kstDay(),myKey(),k];
 if(PICKS.some(r=>r.join('|')===row.join('|')))return;PICKS.push(row);
 try{await ghPutJSON(SHARE_REPO,"coach-picks.json",x=>{const since=new Date(Date.now()-31*864e5).toISOString().slice(0,10);const L=((x&&x.log)||[]).filter(r=>Array.isArray(r)&&r[0]>=since);if(!L.some(r=>r.join('|')===row.join('|')))L.push(row);PICKS=L;return{log:L}},`Coach pick: ${row[1]} ${k}`)}catch(e){}}
function pracStart(){clearInterval(PRAC_T);PRAC_T=setInterval(()=>{if(document.hidden)return;PRAC_N++;if(PRAC_N>=3)pracFlush()},60e3)}
function pracStop(){clearInterval(PRAC_T);PRAC_T=null;const extra=t0?Math.round(((Date.now()-t0)/60e3)%1):0;PRAC_N+=extra>0&&PRAC_N===0?1:0;pracFlush()}
async function pracFlush(){const n=PRAC_N;if(ZH){if(n){PRAC_N=0;const P=store.get('practice',{}),d=kstDay();P[d]=(P[d]||0)+n;store.set('practice',P)}return}if(!n||!loggedIn()||window.__VC_DEMO_AUTH)return;PRAC_N=0;const d=kstDay(),id=myKey();
 try{await ghPutJSON(SHARE_REPO,"practice.json",x=>{const o=x&&x.users?x:{users:{}};const u=o.users[id]||{};u[d]=(u[d]||0)+n;
   Object.keys(u).sort().slice(0,-120).forEach(k=>delete u[k]);o.users[id]=u;return o},`Practice: ${id} +${n}m`)}catch(e){PRAC_N+=n}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&PRAC_N)pracFlush()});
function reviewInfo(){if(ZH)return null;if(reviewInfo.v!==undefined)return reviewInfo.v;const q=new URLSearchParams(location.search);
 return reviewInfo.v=q.get('review')==='1'?{ex:String(q.get('ex')||'').split('|').map(x=>x.trim().slice(0,60)).filter(Boolean).slice(0,5)}:null}
function reviewSys(){const e=reviewInfo().ex;return `\nThis is a 5-minute REVIEW right after today's real class with the human teacher.`+(e.length?` Practise these expressions from today's class feedback, one at a time: ${e.map(x=>'"'+x+'"').join(', ')}. For each: ask a short question that makes the learner use it in their own sentence, then correct and move to the next.`:` Ask what they learned in today's class, then help them say 3 useful sentences about it naturally.`)}
function reviewGreet(){const e=reviewInfo().ex,n=callName(),c=TT().n;return e.length?`Hi ${n}, I'm ${c}! Let's review today's class in 5 minutes. First expression: "${e[0]}". Can you make your own sentence with it?`:`Hi ${n}, I'm ${c}! Let's review today's class. What did you learn or talk about today?`}
(async function(){
 try{if(loggedIn()&&!window.__VC_DEMO_AUTH){const d=await ghGetJSON(SHARE_REPO,"coach-picks.json");PICKS=(d&&d.log)||[]}}catch(e){}
 // 동영상 코치가 아닌 선생님이 저장돼 있으면(주소 ?t= 없이) 인기 1위 동영상 코치로
 const q=new URLSearchParams(location.search).get('t');
 if(!VIDEO[teacherK]&&!q){teacherK=coachRank().R[0].k;store.set('teacher',teacherK)}
 if(q&&VIDEO[q])logPick(q);
 try{renderTeacher()}catch(e){}})();

/* ---- ⏰ Zoom 수업 시간 알림 (../zoom-alert.js) ---- */
window.addEventListener('zoom-alert:soon',()=>{const say=`We have about 5 minutes until your Zoom class, so let's wrap up. One last quick question: what is one sentence you want to try in class today?`;
 if(live&&live.sendText){try{live.sendText('(Zoom class starts in 5 minutes. Briefly tell the learner we are wrapping up and ask ONE last short question.)')}catch(e){}return}
 if($('#session').hidden)return;hist.push({role:'coach',text:say,by:'coach'});renderTx();cap(TT().n,say);speak(say)});
window.addEventListener('zoom-alert:stop',()=>{try{if(live)live.stop()}catch(e){}try{rec&&rec.stop();speechSynthesis.cancel()}catch(e){}
 if(tick){clearInterval(tick);tick=null;pracStop()}setS('idle')});
})();
