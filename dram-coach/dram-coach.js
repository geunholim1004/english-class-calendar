/* Edward AI Coach · DRAM 공부 (dram-coach/) — 마스터(edward100) 전용
   - 화면: 음성 코치(voice-coach)와 같은 CSS·동영상 선생님(VideoFace)·자막 오버레이를 그대로 씀
   - 강의 데이터: 비공개 저장소 english-class-private/dram/ (index.json → w1.json …). 공개 저장소에는 강의 내용이 없음
   - 강의·퀴즈 음성: 기기 음성(speechSynthesis, 한국어) → AI 토큰 0
   - 글자 질문: 코치와 같은 Gemini 키(edward-coach-secret-v1) 텍스트 1회 / 말로 질문: Gemini Live (live-coach.js)
   - 진도: 이 기기 + english-class-private/dram/progress.json (다른 기기에서 이어짐) */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VC = document.documentElement.dataset.vc || "../voice-coach/";
const MASTER_ID = "edward100";

/* ---- 선생님: 음성 코치의 동영상 여자 선생님들 ---- */
const V = (k, v) => ({talk:`${VC}teachers/video/${k}-talk.mp4?v=${v}`, listen:`${VC}teachers/video/${k}-listen.mp4?v=${v}`, poster:`${VC}teachers/video/${k}-poster.jpg?v=${v}`});
const TEACHERS = [
  {k:"sophie", n:"Sophie", d:"우아하고 맑은 목소리", v:V("sophie","s3"), lv:"Erinome", vs:"우아하고 맑고 또렷한"},
  {k:"emma",   n:"Emma",   d:"밝고 청량한 목소리", v:V("emma","hq"), lv:"Zephyr", vs:"밝고 상큼하고 청량한"},
  {k:"clara",  n:"Clara",  d:"부드럽고 차분한 목소리", v:V("clara","hq"), lv:"Despina", vs:"부드럽고 차분하고 고운"},
  {k:"maya",   n:"Maya",   d:"자신감 있는 발표형 목소리", v:V("maya","hq"), lv:"Autonoe", vs:"밝고 자신감 있고 또랑또랑한"},
  {k:"luna",   n:"Luna",   d:"산뜻하고 경쾌한 목소리", v:V("luna","hq"), lv:"Aoede", vs:"산뜻하고 경쾌하고 청량한"}
];

/* ---- 저장 ---- */
const LS = "dram-coach-v2";
let st = {done:{}, wrong:[], teacher:"sophie", voice:"", rate:1, auto:true, at:0};
try{ Object.assign(st, JSON.parse(localStorage.getItem(LS) || "{}")); }catch(e){}
/* 담임 선생님: 강의 목소리는 담임 한 분으로 (무료 한도 절약). temp = '이번 강의만' 다른 선생님 */
let temp = null;
if(!st.homeroom && (Object.keys(st.done || {}).length || Object.keys(st.pos || {}).length)) st.homeroom = st.teacher;   // 이미 듣던 선생님을 담임으로
const curK = () => temp || st.homeroom || st.teacher;
const TT = () => TEACHERS.find(t => t.k === curK()) || TEACHERS[0];
const HR = () => TEACHERS.find(t => t.k === st.homeroom);
let voiceReady = {};   // 목소리 이름 → 강의·퀴즈 목소리가 모두 준비된 챕터 수
async function loadVoiceReady(){
  if(MODE !== "site") return;
  await Promise.all(TEACHERS.map(async t => {
    try{ const r = await fetch(ghUrl(privRepo(), "dram/audio/" + t.lv) + "?t=" + Date.now(), {headers:ghH(), cache:"no-store"});
      if(!r.ok){ voiceReady[t.lv] = 0; return; }
      const names = (await r.json()).map(x => x.name), ids = new Set(names.filter(n => /-A\.bin$/.test(n)).map(n => n.slice(0, -6)));
      voiceReady[t.lv] = [...ids].filter(id => names.includes(id + "-B.bin")).length;
    }catch(e){} }));
  if(!$("#picker").hidden) renderTeacher();
}
function chooseTeacher(k){
  const hr = st.homeroom;
  if(!hr || k === hr){ if(!hr){ st.homeroom = k; st.teacher = k; save(true); addLine("t", `${TEACHERS.find(t => t.k === k).n} 선생님이 담임이 됐어요. 강의 목소리는 이 선생님 한 분으로 만들어요.`, true); }
    temp = null; $("#hrPanel").hidden = true; renderTeacher(); openSession(); if(cur) pick(cur.id); return; }
  const t = TEACHERS.find(x => x.k === k), h = HR(), n = voiceReady[t.lv] || 0;
  const p = $("#hrPanel"); p.hidden = false;
  p.innerHTML = `<p><b>${esc(t.n)} 선생님</b>으로 바꿀까요? 지금 담임은 <b>${esc(h.n)} 선생님</b>이에요.<br>${esc(t.n)} 선생님 목소리로 준비된 챕터: <b>${n}개</b>. ${n ? "" : "듣는 챕터마다 새 목소리를 만들어서 하루 무료 한도를 써요."} 진도와 점수는 그대로예요.</p>
    <div class="row"><button class="btn pri" id="hrSet" type="button">${esc(t.n)} 선생님을 담임으로</button><button class="btn" id="hrOnce" type="button">이번 강의만 ${esc(t.n)} 선생님과</button><button class="btn" id="hrNo" type="button">취소 (${esc(h.n)} 선생님 그대로)</button></div>`;
  p.scrollIntoView({behavior:"smooth", block:"center"});
  $("#hrSet").addEventListener("click", () => { st.homeroom = k; st.teacher = k; temp = null; save(true); p.hidden = true; renderTeacher(); openSession(); if(cur) pick(cur.id); addLine("t", `이제 ${t.n} 선생님이 담임이에요.`, true); });
  $("#hrOnce").addEventListener("click", () => { temp = k; p.hidden = true; renderTeacher(); openSession(); if(cur) pick(cur.id); addLine("t", `이번 강의만 ${t.n} 선생님이 맡아요. 다음에 들어오면 다시 ${h.n} 선생님 교실이에요.`, true); });
  $("#hrNo").addEventListener("click", () => { p.hidden = true; });
}
let syncTimer = null;
function save(remote){ st.at = Date.now(); try{ localStorage.setItem(LS, JSON.stringify(st)); }catch(e){} if(remote && MODE === "site"){ clearTimeout(syncTimer); syncTimer = setTimeout(pushProgress, 2500); } }

/* ---- 로그인 · 비공개 저장소 ---- */
const AUTHKEY = "eng-class-gh-auth";
let auth = null; try{ auth = JSON.parse(localStorage.getItem(AUTHKEY) || "null"); }catch(e){}
const isMaster = () => !!(auth && auth.token && auth.owner && auth.role !== "sub");
const privRepo = () => (auth && auth.privRepo) || "english-class-private";
const ghUrl = (repo, path) => "https://api.github.com/repos/" + encodeURIComponent(auth.owner) + "/" + encodeURIComponent(repo) + "/contents/" + path;
const ghH = () => ({Authorization:"Bearer " + auth.token, Accept:"application/vnd.github+json"});
async function ghJSON(repo, path){
  const r = await fetch(ghUrl(repo, path) + "?t=" + Date.now(), {headers:ghH(), cache:"no-store"});
  if(r.status === 404) return {data:null, sha:null};
  if(!r.ok) throw new Error("GitHub " + r.status);
  const j = await r.json();
  const txt = new TextDecoder().decode(Uint8Array.from(atob(String(j.content || "").replace(/\s/g, "")), c => c.charCodeAt(0)));
  return {data: JSON.parse(txt), sha: j.sha};
}
let progSha = null;
async function pushProgress(){
  try{
    const g = await ghJSON(privRepo(), "dram/progress.json"); progSha = g.sha;
    const body = {message:"DRAM study progress", content: btoa(unescape(encodeURIComponent(JSON.stringify({done:st.done, wrong:st.wrong.slice(-80), homeroom:st.homeroom || "", at:st.at}, null, 1))))};
    if(progSha) body.sha = progSha;
    const r = await fetch(ghUrl(privRepo(), "dram/progress.json"), {method:"PUT", headers:Object.assign(ghH(), {"Content-Type":"application/json"}), body: JSON.stringify(body)});
    if(r.ok){ progSha = (await r.json()).content.sha; $("#linkState").textContent = "진도 저장됨"; setTimeout(() => { if($("#linkState").textContent === "진도 저장됨") $("#linkState").textContent = ""; }, 2500); }
  }catch(e){}
}
let remoteHR = false;
async function pullProgress(){
  try{ const g = await ghJSON(privRepo(), "dram/progress.json"); progSha = g.sha;
    remoteHR = !!(g.data && g.data.homeroom);
    if(g.data && (g.data.at || 0) > (st.at || 0)){ st.done = g.data.done || {}; st.wrong = g.data.wrong || []; st.at = g.data.at; if(g.data.homeroom) st.homeroom = g.data.homeroom; try{ localStorage.setItem(LS, JSON.stringify(st)); }catch(e){} }
  }catch(e){}
}

/* ---- 강의 데이터 ---- */
let DATA = {weeks:[], upcoming:[]}, CH = [];
async function loadData(){
  if(window.DRAM_DEMO){ DATA = window.DRAM_DEMO; }
  else {
    try{
      const idx = (await ghJSON(privRepo(), "dram/index.json")).data || {weeks:[]};
      const weeks = [];
      for(const w of idx.weeks || []){ const d = (await ghJSON(privRepo(), "dram/" + w.file)).data; if(d) weeks.push(d); }
      DATA = {weeks, upcoming: idx.upcoming || []};
      try{ localStorage.setItem("dram-coach-cache", JSON.stringify(DATA)); }catch(e){}
    }catch(e){
      try{ DATA = JSON.parse(localStorage.getItem("dram-coach-cache") || "null") || DATA; }catch(x){}
      note("강의를 불러오지 못해 이 기기에 저장된 사본을 보여 줘요.");
    }
  }
  CH = []; DATA.weeks.forEach(w => (w.chapters || []).forEach(c => CH.push(Object.assign({week:w.week}, c))));
}

/* ---- ✨ 강의 바로 만들기: 목록에서 '준비 중' 주차·날을 고르면 그 자리에서 Gemini(텍스트)로 강의를 만들어 비공개 저장소에 저장 ----
   한 번에 한 날(챕터)만 → 텍스트 AI 1~2번. 주차에 날별 계획(plan)이 없으면 같은 호출에서 5일 계획도 만들어 저장. */
const DAYS = 5;
async function ghPutJSON(path, obj, msg){
  let sha = null; try{ sha = (await ghJSON(privRepo(), path)).sha; }catch(e){}
  const body = {message:msg, content:btoa(unescape(encodeURIComponent(JSON.stringify(obj, null, 1))))}; if(sha) body.sha = sha;
  const r = await fetch(ghUrl(privRepo(), path), {method:"PUT", headers:Object.assign(ghH(), {"Content-Type":"application/json"}), body:JSON.stringify(body)});
  if(!r.ok) throw new Error("저장 실패 (GitHub " + r.status + ")");
}
const weekInfo = n => { const w = (DATA.weeks || []).find(x => x.week === n), u = (DATA.upcoming || []).find(x => x.week === n); return {w, u, title:(w && (w.title || w.theme)) || (u && u.title) || "", plan:(w && w.plan) || null}; };
const parseJSON = t => { const m = String(t).replace(/```json|```/g, "").match(/\{[\s\S]*\}/); return JSON.parse(m ? m[0] : t); };
function genPrompt(week, day, info){
  const ex = CH[0] ? JSON.stringify({title:CH[0].title, sub:CH[0].sub, hook:CH[0].hook, lecture:(CH[0].lecture || []).slice(0, 2), battle:(CH[0].battle || []).slice(0, 1), detective:CH[0].detective, quiz:(CH[0].quiz || []).slice(0, 1), tm:CH[0].tm}) : "";
  const done = CH.filter(c => c.week === week).map(c => `D${c.day} ${c.title}`).join(", ") || "없음";
  const allT = CH.map(c => `W${c.week}D${c.day} ${c.title}`).join(", ");
  return `너는 삼성전자 메모리 기술 마케팅 담당 Edward에게 JEDEC LPDDR5X(JESD209-5C)와 LPDDR6(JESD209-6)를 가르치는 DRAM 강의 작가야.
${week}주차 주제: "${info.title}" (하루 25분, ${DAYS}일). 이 주차에 이미 있는 날: ${done}. 다른 주차에서 이미 다룬 것: ${allT}.
${info.plan ? `이 주차 계획: ${info.plan.map((t, i) => `D${i + 1} ${t}`).join(" / ")}. 오늘은 D${day} "${info.plan[day - 1] || ""}".` : `먼저 이 주차 ${DAYS}일 계획(날마다 제목 하나)을 짜고, 그중 D${day}를 써.`}
규칙:
- 한국어, 중학생도 알아듣게. 아파트·택배·도로 같은 비유를 먼저, 그다음 정확한 용어(영어 용어 병기).
- 귀로 듣는 강의: 기호·표·목록 없이 말하듯. lecture는 6~8문단, 문단마다 3~5문장.
- LPDDR5X와 LPDDR6를 비교. 확실하지 않은 수치·타이밍은 지어내지 말고 "원문 표에서 확인해 보세요"라고 써.
- quiz는 4문제, 보기 o는 4개, a는 정답 번호(0부터), e는 한두 문장 해설.
- battle 2개 {topic, lp5x, lp6, say}, detective {mission(스펙 문서에서 찾아볼 것), answer}, tm {ko, en, zh}: 고객에게 쓸 한 문장.
JSON 하나만 답해(설명·코드펜스 없이): {${info.plan ? "" : `"plan":["D1 제목",…${DAYS}개],`}"chapter":{"title","sub","hook","lecture":[…],"battle":[…],"detective":{…},"quiz":[{"q","o":[…],"a","e"}],"tm":{…}}}
${ex ? "형식 예시(1주차 일부): " + ex : ""}`;
}
let genBusy = false;
async function genChapter(week, day){
  if(genBusy) return; if(MODE !== "site"){ note("정식 버전(마스터 로그인)에서만 만들 수 있어요."); return; }
  if(!gem.key){ note("Gemini 키가 있어야 강의를 만들 수 있어요."); return; }
  genBusy = true; genMsg = `✨ ${week}주차 D${day} 강의를 만드는 중… (30초~1분)`; renderScenes();
  try{
    const info = weekInfo(week);
    let out = null;
    for(let n = 0; n < 2 && !out; n++){
      try{ const o = parseJSON(await callGemini(genPrompt(week, day, info), [{role:"user", content:`${week}주차 D${day} 강의를 JSON으로 써 줘.`}]));
        const c = o.chapter || o; if(c && c.title && (c.lecture || []).length && (c.quiz || []).length && c.quiz.every(q => Array.isArray(q.o) && q.o.length >= 2 && Number.isInteger(+q.a) && +q.a >= 0 && +q.a < q.o.length)) out = o; }catch(e){ if(n) throw e; }
    }
    if(!out) throw new Error("강의 형식이 맞지 않아요");
    const c = Object.assign({id:`w${week}d${day}`, day, gen:new Date().toISOString().slice(0, 10)}, out.chapter || out);
    c.quiz.forEach(q => q.a = +q.a);
    const file = `w${week}.json`;
    let wf = null; try{ wf = (await ghJSON(privRepo(), "dram/" + file)).data; }catch(e){}
    wf = wf || {week, title:info.title, chapters:[]};
    if(!wf.plan && Array.isArray(out.plan)) wf.plan = out.plan.slice(0, DAYS).map(String);
    wf.chapters = (wf.chapters || []).filter(x => x.day !== day).concat([c]).sort((a, b) => a.day - b.day);
    await ghPutJSON("dram/" + file, wf, `DRAM 강의 만들기: ${week}주차 D${day} ${c.title}`);
    const idx = (await ghJSON(privRepo(), "dram/index.json")).data || {weeks:[], upcoming:[]};
    if(!(idx.weeks || []).some(x => x.week === week)){ idx.weeks = (idx.weeks || []).concat([{week, file}]).sort((a, b) => a.week - b.week); }
    if(wf.chapters.length >= DAYS) idx.upcoming = (idx.upcoming || []).filter(x => x.week !== week);
    await ghPutJSON("dram/index.json", idx, `DRAM 목록: ${week}주차 D${day} 추가`);
    await loadData(); genMsg = ""; genBusy = false; selOpen = false;
    addLine("t", `✨ ${week}주차 D${day} 「${c.title}」 강의를 만들었어요. 바로 시작해요!`, true);
    pick(c.id); loadVoiceReady();
  }catch(e){ genMsg = "강의를 만들지 못했어요(" + (e.message || "오류") + "). 다시 눌러 주세요."; }
  genBusy = false; renderScenes();
}

/* ---- AI ---- */
let MODE = "none", sample = null, gem = {key:"", model:""};
try{ const s = JSON.parse(localStorage.getItem("edward-coach-secret-v1") || "{}"); gem.key = s.geminiKey || ""; gem.model = s.geminiModel || ""; }catch(e){}
const unmask = t => { try{ return atob(String(t).split("").reverse().join("")).split("").reverse().join(""); }catch(e){ return ""; } };
async function loadSharedKey(){   // 이 기기에 키가 없으면 코치가 공유한 키(english-class-share/coach-ai.json)를 씀
  if(gem.key || !auth || !auth.token) return;
  try{ const d = (await ghJSON("english-class-share", "coach-ai.json")).data;
    if(d && d.k && d.k.geminiKey){ gem.key = unmask(d.k.geminiKey); if(!gem.model && d.k.geminiModel) gem.model = String(d.k.geminiModel); } }catch(e){}
}
/* 글자 질문 답변: 영어 코치와 같은 방식 — 지금 쓸 수 있는 Gemini 텍스트 모델을 목록에서 골라 시도,
   모두 막히면 코치에 넣어 둔 Groq·OpenRouter 키로 (있을 때만) */
let secretAll = {}; try{ secretAll = JSON.parse(localStorage.getItem("edward-coach-secret-v1") || "{}"); }catch(e){}
const TXT_CACHE = "edward-coach-models-v2";
async function geminiTextModels(){
  try{ const c = JSON.parse(localStorage.getItem(TXT_CACHE) || "{}").gemini; if(c && Date.now() - c.t < 864e5 && c.ids.length) return c.ids; }catch(e){}
  let ids = [];
  try{ const d = await (await fetch("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {headers:{"x-goog-api-key":gem.key}})).json();
    ids = (d.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent") && /gemini/.test(m.name) && /flash/.test(m.name) && !/image|tts|live|audio|embed|thinking-exp|computer|robotics/i.test(m.name)).map(m => m.name.replace(/^models\//, ""));
    const pref = [/flash-latest$/, /flash-lite-latest$/, /\d-flash$/, /\d-flash-lite$/, /flash/], r = id => { const i = pref.findIndex(x => x.test(id)); return i < 0 ? 99 : i; };
    ids.sort((x, y) => r(x) - r(y));
    if(ids.length){ const all = JSON.parse(localStorage.getItem(TXT_CACHE) || "{}"); all.gemini = {t:Date.now(), ids}; localStorage.setItem(TXT_CACHE, JSON.stringify(all)); }
  }catch(e){}
  return ids;
}
async function gemOnce(m, system, msgs){
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(m) + ":generateContent", {method:"POST",
    headers:{"content-type":"application/json", "x-goog-api-key":gem.key},
    body: JSON.stringify({systemInstruction:{parts:[{text:system}]}, contents: msgs.map(x => ({role: x.role === "assistant" ? "model" : "user", parts:[{text:x.content}]}))})});
  const d = await r.json().catch(() => ({}));
  if(!r.ok){ const e = new Error((d.error && d.error.message) || ("오류 " + r.status)); e.status = r.status; throw e; }
  const tx = ((((d.candidates || [])[0] || {}).content || {}).parts || []).filter(p => p.text && !p.thought).map(p => p.text).join("").trim();
  if(!tx){ const e = new Error("빈 답변"); e.status = 0; throw e; }
  return tx;
}
async function openAICompat(url, key, model, system, msgs, extra){
  const r = await fetch(url, {method:"POST", headers:Object.assign({"content-type":"application/json", authorization:"Bearer " + key}, extra || {}),
    body: JSON.stringify({model, max_tokens:900, temperature:0.4, messages:[{role:"system", content:system}].concat(msgs)})});
  const d = await r.json().catch(() => ({})); if(!r.ok) throw new Error((d.error && d.error.message) || ("오류 " + r.status));
  return String((((d.choices || [])[0] || {}).message || {}).content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
}
async function callGemini(system, msgs){
  const why = e => e.status === 429 ? "사용량 한도" : e.status === 401 || e.status === 403 || (e.status === 400 && /api key/i.test(e.message)) ? "키 오류" : e.status === 404 ? "모델 없음" : e.status >= 500 ? "서버 혼잡" : (e.message || "오류");
  let last = "", tried = new Set();
  if(gem.key){
    let queue = gem.model ? [gem.model.replace(/^models\//, "")] : [], listed = false;
    for(let n = 0; n < 5; n++){
      if(!queue.length && !listed){ listed = true; queue = (await geminiTextModels()).filter(m => !tried.has(m)); }
      const m = queue.shift(); if(!m) break; tried.add(m);
      try{ return await gemOnce(m, system, msgs); }
      catch(e){ last = "Gemini " + why(e); if(why(e) === "키 오류") break; }
    }
  }
  if(secretAll.groqKey){ try{ return await openAICompat("https://api.groq.com/openai/v1/chat/completions", secretAll.groqKey, secretAll.groqModel || "llama-3.3-70b-versatile", system, msgs); }catch(e){ last += " · Groq 실패"; } }
  if(secretAll.orKey){ try{ return await openAICompat("https://openrouter.ai/api/v1/chat/completions", secretAll.orKey, secretAll.orModel || "meta-llama/llama-3.3-70b-instruct:free", system, msgs, {"HTTP-Referer": location.origin, "X-Title": "Edward DRAM Coach"}); }catch(e){ last += " · OpenRouter 실패"; } }
  throw new Error(last || "AI 키가 없어요");
}
function teacherSys(voice){
  const c = cur;
  return `너는 ${TT().n} 선생님이야. 삼성전자에서 메모리 기술 마케팅을 하는 Edward에게 JEDEC LPDDR5X(JESD209-5C)와 LPDDR6(JESD209-6)를 가르치는 친절하고 재미있는 여자 DRAM 선생님이야.
규칙:
- 한국어로, 중학생도 알아듣게. 아파트·택배·도로 같은 비유를 먼저, 그다음 정확한 용어.
- ${voice ? "말로 하는 대화라서 한 번에 2~4문장만 말해. 기호·표·목록 없이 말로 풀어." : "답은 4~6문장, 폰 한 화면. 강조는 쓰지 말고 평범한 문장으로."}
- 가능하면 LPDDR5X와 LPDDR6를 한 문장으로 비교해 줘.
- 확실하지 않은 수치·타이밍은 지어내지 말고 '원문 표에서 확인해 보세요'라고 해.
- DRAM과 상관없는 질문이면 짧게 답하고 오늘 수업으로 돌아와.
${c ? `\n지금 강의: ${c.title} (${c.sub})\n강의 내용:\n${[c.hook].concat(c.lecture || []).join("\n")}` : ""}`;
}
let qa = [];
async function ask(text){
  qa.push({role:"user", content:text}); const msgs = qa.slice(-8);
  let out;
  if(sample){ const r = await sample([{role:"user", content: teacherSys(false) + "\n\n(위는 선생님 설정이에요. 이어지는 질문에 선생님으로 답하세요.)"}, {role:"assistant", content:"네, 선생님으로 답할게요."}].concat(msgs), {modelTier:"default", cache:false}); out = String(r.text || "").trim(); }
  else out = await callGemini(teacherSys(false), msgs);
  out = out.replace(/\*\*/g, "").replace(/^#+\s*/gm, "");
  qa.push({role:"assistant", content:out}); return out;
}

/* ---- 화면: 선생님 · 자막 · 기록 ---- */
let talker = null, hist = [], vcapOn = true;
const EN = () => st.lang === "en";   // 영어: 자막(글)만 — 구글 목소리·Gemini Live 토큰은 쓰지 않고 휴대폰 영어 음성 또는 자막 모드
/* 영어판(enx)이 있으면 강의·승부·탐정·퀴즈를 영어로 바꿔 보여 줌 */
function loc(c){
  if(!c || !EN() || !c.enx) return c;
  const x = c.enx;
  return Object.assign({}, c, {title:x.title || c.title, sub:x.sub || c.sub, hook:x.hook || c.hook, lecture:x.lecture || c.lecture,
    battle:x.battle || c.battle, detective:x.detective || c.detective, quiz:x.quiz || c.quiz, _en:true});
}
function face(t){ return `<img src="${esc(VC)}teachers/thumbs/${esc(t.k)}.jpg" alt="">`; }
function renderTeacher(){
  const t = TT(), av = $("#orb");
  $("#call").classList.toggle("vid", !!window.VideoFace);
  if(window.VideoFace && av.dataset.k !== t.k){ if(talker) talker.stop(); av.dataset.k = t.k; talker = new VideoFace(av, t.v); talker.setMode($("#call").dataset.s || "idle"); }
  else if(!window.VideoFace){ av.innerHTML = face(t); }
  $("#chosen").innerHTML = face(t) + `<div><b>${t.k === st.homeroom ? "⭐ 담임 " : ""}${esc(t.n)} 선생님</b><span>${temp ? "이번 강의만 · " : "DRAM 강의 · "}${esc(t.d)}</span></div>`;
  const h = HR();
  $("#pickTitle").firstChild.textContent = h ? `선생님 바꾸기 · 지금 담임은 ${h.n} 선생님 ` : "담임 선생님을 정해 주세요 ";
  $("#hrNote").hidden = !!h; $("#backHome").hidden = !h;
  $("#tname").innerHTML = `${esc(t.n)} 선생님<span>LPDDR5X → LPDDR6 · 한국어 강의</span>`;
  $("#teachers").innerHTML = TEACHERS.map(x => { const n = voiceReady[x.lv];
    return `<button class="tc" data-k="${x.k}" aria-pressed="${x.k === t.k}" type="button">${x.k === st.homeroom ? '<span class="hr">⭐ 담임</span>' : ""}${face(x)}<b>${esc(x.n)}</b><span>${esc(x.d)}</span>${n === undefined ? "" : `<span class="vr${n ? "" : " none"}">${n ? `🎙 목소리 준비 ${n}챕터` : "목소리 아직 없음"}</span>`}</button>`; }).join("");
  document.querySelectorAll(".tc").forEach(b => b.addEventListener("click", () => chooseTeacher(b.dataset.k)));
}
const STATE = {idle:"대기 중 · ▶ 강의 시작 또는 선생님 얼굴을 누르세요", speak:"선생님이 강의하는 중", think:"선생님이 생각하는 중", listen:"듣는 중 · 말을 마치면 잠시 멈추세요", quiz:"퀴즈 · 아래에서 답을 고르세요", pause:"잠깐 멈춤 · ▶ 이어서 듣기"};
function setS(s){ $("#call").dataset.s = s === "quiz" || s === "pause" ? "idle" : s; $("#stateTx").textContent = STATE[s] || ""; if(talker) talker.setMode(s === "quiz" || s === "pause" ? "idle" : s); }
function note(t){ $("#linkState").textContent = t || ""; }
function addLine(role, text, sys){ hist.push({role, text, sys}); if(hist.length > 200) hist.shift(); renderHist(); }
function renderHist(){
  const tx = $("#tx");
  tx.innerHTML = hist.map(m => `<p class="${m.role === "user" ? "me" : "t"}${m.sys ? " sys" : ""}">${m.sys ? "" : `<b>${m.role === "user" ? "Edward" : esc(TT().n)}</b>`}${esc(m.text)}</p>`).join("");
  tx.scrollTop = tx.scrollHeight; renderVcap();
}
/* 자막: 지금 읽는 곳을 따라 자동으로 스크롤. 손으로 끌면 지난 내용을 볼 수 있고, 손을 떼면 다시 읽는 곳으로 돌아감 */
let spk = {text:"", t0:0, dur:0, ci:-1, len:0};   // 지금 말하는 문장과 진행 위치
let vcapHold = false, vcapHoldT = 0;
function spkStart(text, durMs){ spk = {text:String(text || ""), t0:Date.now(), dur:durMs || 0, ci:-1, len:0}; }
function spkEnd(){ spk.dur = 0; spk.ci = -1; spk.done = true; hiliteVcap(); }
function spkFrac(){
  if(!spk.text || spk.done) return 1;
  if(spk.ci >= 0 && spk.len) return Math.min(1, spk.ci / spk.len);
  if(spk.dur) return Math.min(1, (Date.now() - spk.t0) / spk.dur);
  return 0;
}
function renderVcap(){
  const box = $("#vcap"); if(!box || !$("#call").classList.contains("vid")) return;
  const ls = hist.filter(m => !m.sys).slice(-12);
  let lastT = -1; ls.forEach((m, k) => { if(m.role !== "user") lastT = k; });
  box.innerHTML = ls.map((m, k) => {
    let body = esc(m.text);
    if(k === lastT){ let o = 0; body = String(m.text).split(/(\s+)/).map(w => { const h = /^\s+$/.test(w) ? esc(w) : `<span class="w" data-o="${o}">${esc(w)}</span>`; o += w.length; return h; }).join(""); }
    return `<div class="ln ${m.role === "user" ? "u" : "t"}${k < ls.length - 2 ? " old" : ""}${k === lastT ? " cur" : ""}" data-len="${String(m.text).length}"><b>${m.role === "user" ? "나" : esc(TT().n)}</b>${body}</div>`; }).join("");
  hiliteVcap(true);
}
function hiliteVcap(jump){
  const box = $("#vcap"); if(!box) return;
  const ln = box.querySelector(".ln.cur"); if(!ln) return;
  const speaking = spk.text && !spk.done && ln.textContent.replace(/^\S+/, "").trim().length > 0;
  const at = speaking ? spkFrac() * (+ln.dataset.len || 1) : Infinity;
  let now = null;
  ln.querySelectorAll(".w").forEach(w => { const o = +w.dataset.o; const later = o > at; w.classList.toggle("dim", speaking && later); if(!later) now = w; });
  if(!vcapHold){
    const target = speaking && now ? now : ln.lastElementChild || ln;
    const y = target.offsetTop - box.clientHeight * 0.4;
    const top = speaking ? Math.max(0, y) : box.scrollHeight;
    if(Math.abs(box.scrollTop - top) > 4) box.scrollTo({top, behavior: jump ? "auto" : "smooth"});
  }
}
setInterval(() => { if(spk.text && !spk.done) hiliteVcap(false); }, 300);
(function(){
  const box = $("#vcap");
  const hold = () => { vcapHold = true; clearTimeout(vcapHoldT); };
  const release = ms => { clearTimeout(vcapHoldT); vcapHoldT = setTimeout(() => { vcapHold = false; $("#vlatest").classList.remove("show"); hiliteVcap(false); }, ms); };
  box.addEventListener("touchstart", hold, {passive:true});
  box.addEventListener("pointerdown", hold);
  ["touchend", "touchcancel", "pointerup", "pointercancel"].forEach(ev => box.addEventListener(ev, () => release(1200), {passive:true}));
  box.addEventListener("wheel", () => { hold(); release(1500); }, {passive:true});
  box.addEventListener("scroll", () => { if(vcapHold) $("#vlatest").classList.add("show"); }, {passive:true});
  $("#vlatest").addEventListener("click", e => { e.stopPropagation(); vcapHold = false; $("#vlatest").classList.remove("show"); hiliteVcap(false); });
  $("#vcapT").addEventListener("click", e => { e.stopPropagation(); vcapOn = !vcapOn; $("#call").classList.toggle("vcapoff", !vcapOn); $("#vcapT").textContent = vcapOn ? "자막 끄기" : "자막 켜기"; });
})();

/* ---- 기기 음성 (한국어 여자 목소리 우선) ---- */
const FEM = /female|yuna|sunhi|seoyeon|heami|jimin|ji-?min|sora|여자|여성|google 한국의/i;
const allVoices = () => (window.speechSynthesis && speechSynthesis.getVoices()) || [];
const LANG_NAME = {ko:/korean|한국|ko[-_]?kr/i, en:/english|en[-_]?(us|gb)/i, zh:/chinese|中文|普通话|zh[-_]?cn|mandarin/i};
function voices(lang){ return allVoices().filter(v => String(v.lang || "").replace("_", "-").toLowerCase().startsWith(lang) || (LANG_NAME[lang] && LANG_NAME[lang].test(v.name + " " + v.lang))); }
const MALE = /\bmale|남자|남성|injoon|minsu|jinho|hyunsu|bongjin|gookmin|daniel|alex\b|fred|\btom\b|guy|davis|tony|jason|\beric\b|christopher|roger|andrew|brian|ryan|thomas|aaron|david|mark|james|arthur|oliver|rishi|reed|eddy|grandpa|rocko|ralph|albert|junior/i;
const FEM_EN = /female|samantha|victoria|karen|serena|moira|tessa|fiona|kate|susan|zira|hazel|allison|ava\b|aria|jenny|michelle|sonia|libby|natasha|clara|emma|ashley|jane|nancy|olivia|flo\b|sandy|shelley|grandma|google us english$/i;
/* 남자 목소리는 피하고 여자 목소리를 먼저: 여자로 확실 → 남자 아님 → 아무거나 */
const femFirst = (list, fem) => list.find(v => fem.test(v.name) && !MALE.test(v.name)) || list.find(v => !MALE.test(v.name)) || list[0] || null;
const enVoice = lang => { const en = voices("en"), l = String(lang || "en-US").toLowerCase(); return femFirst(en.filter(v => String(v.lang).replace("_", "-").toLowerCase() === l).concat(en), FEM_EN); };
function koVoice(){ const ko = voices("ko"); return ko.find(v => v.name === st.voice && !MALE.test(v.name)) || femFirst(ko, FEM); }
function renderVoices(){
  const ko = voices("ko"), cur = koVoice(), sel = $("#voiceSel");
  sel.innerHTML = ko.length ? ko.map(v => `<option value="${esc(v.name)}"${cur && v.name === cur.name ? " selected" : ""}>${esc(v.name)}</option>`).join("") : '<option value="">기기 기본 한국어 음성</option>';
  const all = allVoices(), langs = [...new Set(all.map(v => v.lang))].slice(0, 12).join(", ");
  $("#voiceHint").textContent = ko.length ? "" : `목록에 한국어 음성이 안 보여도 '들어 보기'를 눌러 보세요. 기기의 기본 한국어 음성으로 읽어요. 영어 억양으로 들리면 휴대폰 설정 → 텍스트 음성 변환에서 Google 엔진 + 한국어 음성 데이터를 받아 주세요. (찾은 음성 ${all.length}개${langs ? ": " + langs : ""})`;
}
if(window.speechSynthesis){ speechSynthesis.onvoiceschanged = renderVoices; let n = 0; const poll = setInterval(() => { renderVoices(); if(++n > 20 || voices("ko").length) clearInterval(poll); }, 400); }
$("#voiceSel").addEventListener("change", e => { st.voice = e.target.value; save(); });
$("#voiceTest").addEventListener("click", () => { if(window.GeminiTTS) GeminiTTS.unlock(); (AV.segs.hook ? say("hook", "") : speak("안녕하세요, Edward님! 오늘도 같이 DRAM 공부해 볼까요?")).then(() => setS("idle")); });
$("#regenVoice").addEventListener("click", () => { if(!cur) return; if(!gem.key){ setVoiceNote("Gemini 키가 있어야 목소리를 만들 수 있어요."); return; } stop(false); prepareVoice(cur, true); });
const sayify = t => String(t).replace(/~/g, " 에서 ").replace(/×/g, " 곱하기 ").replace(/(\d)\s*Gb\b/g, "$1 기가비트").replace(/GB\/s/g, "기가바이트 퍼 세컨드").replace(/Mbps/g, "메가 비피에스").replace(/nCK/g, " 클록").replace(/→/g, ", ").replace(/[•·]/g, ", ");
/* ---- ⏳ 목소리 버퍼링 표시: 말을 시작했는데 소리가 아직 안 나오면 영상 가운데에 도는 고리 + 막대로 보여 줌 ---- */
const Buf = (() => {
  let t0 = 0, iv = null, showT = null, el = null;
  function mk(){
    if(el) return el; const av = $("#orb"); if(!av) return null;
    el = document.createElement("div"); el.className = "bufov"; el.setAttribute("aria-live", "polite");
    el.innerHTML = `<div class="ring"></div><b class="bt"></b><div class="bar"><i></i></div>`;
    av.appendChild(el); return el;
  }
  function start(label){
    stop(); t0 = Date.now();
    showT = setTimeout(() => {   // 0.6초 안에 소리가 나면 아예 안 보임
      const e = mk(); if(!e) return; e.classList.add("on");
      const L = () => label || (typeof EN === "function" && EN() ? "Getting the voice ready" : "목소리 준비 중");
      const tick = () => { const s = (Date.now() - t0) / 1000; e.querySelector(".bt").textContent = `${L()} · ${s.toFixed(0)}초`;
        e.querySelector(".bar i").style.width = Math.min(100, s / 6 * 100) + "%"; };
      tick(); iv = setInterval(tick, 250);
    }, 600);
  }
  function stop(){ clearTimeout(showT); clearInterval(iv); showT = iv = null; if(el) el.classList.remove("on"); }
  function label(t){ if(el && el.classList.contains("on")) el.querySelector(".bt").textContent = t; }
  return {start, stop, label};
})();
let utt = null, devOK = false, devFail = 0;
const devUsable = () => !!window.speechSynthesis && devFail < 2;
function speak(text, lang){
  return new Promise(res => {
    if(!window.speechSynthesis){ res(); return; }
    try{ speechSynthesis.cancel(); }catch(e){}
    const u = new SpeechSynthesisUtterance(lang ? text : sayify(text));
    if(lang){ const v = /^en/i.test(lang) ? enVoice(lang) : voices(lang.slice(0, 2).toLowerCase())[0]; if(v) u.voice = v; u.lang = lang; }
    else { const v = koVoice(); if(v) u.voice = v; u.lang = "ko-KR"; }
    u.rate = st.rate || 1; let done = false, started = false; const fin = () => { if(done) return; done = true; Buf.stop(); spkEnd(); if(utt === u) utt = null; res(started); };
    const said = lang ? text : sayify(text); spkStart(text, 1500 + String(text).length * (lang ? 70 : 180) / (st.rate || 1)); spk.len = said.length;
    u.onboundary = e => { if(talker && talker.pulse) talker.pulse(); if(e && e.charIndex >= 0) spk.ci = e.charIndex; };
    u.onstart = () => { Buf.stop(); started = true; devOK = true; devFail = 0; };
    const t0s = Date.now(); u.onend = () => { if(Date.now() - t0s > 900){ started = true; devOK = true; } fin(); }; u.onerror = e => { if(!started) devFail++; fin(); }; utt = u; setS("speak");
    setTimeout(() => { try{ speechSynthesis.speak(u); }catch(e){ devFail++; fin(); } }, 60);   // cancel 직후 바로 speak하면 안드로이드에서 묻히는 경우가 있어 잠깐 쉼
    setTimeout(() => { if(!done && !started){ if(speechSynthesis.speaking) started = true; else { devFail++; fin(); } } }, 2600);   // 소리가 아예 시작되지 않으면 실패로 보고 다음 방법으로
    setTimeout(() => { if(!done && !speechSynthesis.speaking) fin(); }, 1500 + String(text).length * 260 / (st.rate || 1));
    setTimeout(fin, 4000 + String(text).length * 450 / (st.rate || 1));   // 카카오톡 등에서 끝 신호가 안 와도 멈추지 않게
  });
}
function hush(){ Buf.stop(); spkEnd(); try{ speechSynthesis.cancel(); }catch(e){} utt = null; if(window.GeminiTTS) GeminiTTS.stop(); }
const RATES = [0.9, 1, 1.15];
$("#spdBtn").addEventListener("click", () => { st.rate = RATES[(RATES.indexOf(st.rate) + 1) % RATES.length] || 1; save(); $("#spdBtn").textContent = st.rate.toFixed(1) + "×"; });
$("#hfBtn").addEventListener("click", () => { st.auto = !st.auto; save(); $("#hfBtn").setAttribute("aria-pressed", st.auto); });

/* ---- 구글 AI 목소리 (챕터마다 2번만 만들고 비공개 저장소에 저장, 이후엔 토큰 0) ---- */
const VOICE_V = 2;   // 2: 정답·오답 멘트를 해설과 묶고 자르기 방식 개선 → 예전 저장본은 새로 만듦
const styleOf = t => `${t.vs} 목소리의 친절한 젊은 여자 선생님이, 중학생에게 설명하듯 밝고 또박또박한 표준 한국어로 읽어 주세요. 영어와 중국어 문장은 그 언어의 자연스러운 발음으로 읽어 주세요. 문단과 문단 사이에서는 꼭 2초쯤 충분히 쉬어 주세요.`;
function blocks(c){
  const A = [{k:"hook", t:c.hook}];
  (c.lecture || []).forEach((x, i) => A.push({k:"lec" + i, t:x}));
  (c.battle || []).forEach((b, i) => A.push({k:"bat" + i, t:batSay(b, i)}));
  if(c.detective) A.push({k:"det", t:"스펙 탐정 미션! " + c.detective.mission});
  const B = [{k:"qintro", t:"이제 퀴즈로 확인해 볼까요? 정답을 눌러 주세요."}];
  (c.quiz || []).forEach((q, i) => { B.push({k:"q" + i, t:`퀴즈 ${i + 1}번. ${q.q}`}); B.push({k:"ok" + i, t:`${PRAISE[i % PRAISE.length]} ${q.e}`}); B.push({k:"w" + i, t:`${wrongTag(q)} ${q.e}`}); });
  if(c.tm){ B.push({k:"tm", t:"오늘의 TM 한마디! 고객에게 이렇게 말해 보세요. " + c.tm.ko}, {k:"tm_en", t:c.tm.en}, {k:"tm_zh", t:c.tm.zh}); }
  B.push({k:"end_hi", t:"오늘 수업 끝! 훌륭해요. 오늘 내용은 완전히 이해하셨어요."}, {k:"end_mid", t:"오늘 수업 끝! 좋아요. 틀린 문제만 한 번 더 보면 돼요."}, {k:"end_lo", t:"오늘 수업 끝! 괜찮아요, 처음엔 다 어려워요. 한 번 더 들으면 훨씬 쉬워져요."});
  return {A, B};
}
const hash = s => { let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
let AV = {id:"", voice:"", segs:{}, busy:null, msg:""};
const audioPath = (voice, id, part) => `dram/audio/${voice}/${id}-${part}.bin`;
/* ① 휴대폰(브라우저) 안에 목소리·그림 파일을 보관: 한 번 받은 파일은 다음부터 내려받지 않고 바로 씀 (IndexedDB) */
const BinCache = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open("bio-coach-cache", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("bin"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }).catch(() => null));
  async function get(k){ const db = await open(); if(!db) return null;
    return new Promise(res => { try{ const q = db.transaction("bin").objectStore("bin").get(k); q.onsuccess = () => res(q.result ? q.result.buf : null); q.onerror = () => res(null); }catch(e){ res(null); } }); }
  async function put(k, buf){ const db = await open(); if(!db || !buf) return; try{ db.transaction("bin", "readwrite").objectStore("bin").put({buf, at:Date.now()}, k); }catch(e){} }
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }catch(e){}
  return {get, put};
})();
const binKey = path => privRepo() + ":" + path;
const binValid = h => b => { try{ return GeminiTTS.unpack(b).head.h === h; }catch(e){ return false; } };
async function ghGetBin(path, valid){
  const k = binKey(path), c = await BinCache.get(k);
  if(c && (!valid || valid(c))) return c;
  const buf = await ghGetBinNet(path);
  if(buf) BinCache.put(k, buf);
  return buf;
}
async function ghGetBinNet(path){
  const r = await fetch(ghUrl(privRepo(), path) + "?t=" + Date.now(), {headers:Object.assign(ghH(), {Accept:"application/vnd.github.raw"}), cache:"no-store"});
  if(r.status === 404) return null; if(!r.ok) throw new Error("GitHub " + r.status); return r.arrayBuffer();
}
async function ghPutBin(path, bytes, msg){
  let sha = null; try{ const r = await fetch(ghUrl(privRepo(), path) + "?t=" + Date.now(), {headers:ghH(), cache:"no-store"}); if(r.ok) sha = (await r.json()).sha; }catch(e){}
  const body = {message:msg, content:GeminiTTS.bytesToB64(bytes)}; if(sha) body.sha = sha;
  const r = await fetch(ghUrl(privRepo(), path), {method:"PUT", headers:Object.assign(ghH(), {"Content-Type":"application/json"}), body:JSON.stringify(body)});
  if(!r.ok) throw new Error("저장 실패 " + r.status);
  try{ BinCache.put(binKey(path), bytes instanceof ArrayBuffer ? bytes : bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)); }catch(e){}
}
function trimLead(f32, sr){ const lim = Math.round(sr * 0.45); let i = 0; while(i < lim && i < f32.length && Math.abs(f32[i]) < 0.01) i++; return f32.subarray(Math.max(0, i - Math.round(sr * 0.05))); }
function useBlock(list, head, pcm){ list.forEach((x, i) => { const [a, b] = head.segs[i] || [0, 0]; if(b > a) AV.segs[x.k] = {f32: trimLead(pcm.subarray(a, b), head.sr), sr: head.sr}; }); }
function setVoiceNote(t){ AV.msg = t || ""; const el = $("#aiVoice"); if(el) el.textContent = AV.msg; if(!playing) note(AV.msg); }
/* 무료 한도(하루 약 10번)를 다 쓰면 리셋(미국 태평양 자정 = 한국 오후 4~5시)까지 다시 시도하지 않음 */
const QKEY = "dram-tts-quota-until";
function quotaBlocked(){ return !!(window.GeminiTTS && GeminiTTS.allExhausted()); }
function markQuota(){ const d = new Date(); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8); if(t <= Date.now()) t += 864e5; try{ localStorage.setItem(QKEY, String(t)); }catch(e){} }
const resetKST = () => { try{ const x = GeminiTTS.exhausted(), t = Math.max(0, ...Object.values(x)); return t ? new Date(t).toLocaleTimeString("ko-KR", {timeZone:"Asia/Seoul", hour:"numeric", minute:"2-digit"}) : ""; }catch(e){ return ""; } };
function banner(t){ const b = $("#vbanner"); if(!b) return; b.textContent = t || ""; b.hidden = !t; }
const hasKoVoice = () => voices("ko").length > 0;
/* 목소리 준비: 인사 → 강의(A) → 퀴즈(B) 순서로, 저장본이 있으면 불러오고 없으면 만들어 저장.
   bg=true 이면 화면에 쓰지 않고 다음 챕터를 미리 만들어 두기만 함 */
/* 여러 문단을 한 번에 만든 녹음은, 한 번은 Gemini가 들어 보고 자르는 위치를 바로잡아 저장 (head.aligned) */
async function fixCuts(path, buf, head, pcm, list, bg){
  if(list.length < 2 || head.aligned || !gem.key) return head;
  const fk = "dram-align-fail:" + path + ":" + head.h; try{ if(Date.now() - (+localStorage.getItem(fk) || 0) < 864e5) return head; }catch(e){}
  if(!bg) setVoiceNote("🎧 선생님 목소리를 문장별로 맞추는 중… (처음 한 번만)");
  const segs = await Promise.race([GeminiTTS.align({key:gem.key, models:await geminiTextModels(), pcm, sr:head.sr, texts:list.map(x => sayify(x.t))}), sleep(90000).then(() => null)]).catch(() => null);
  if(!segs){ try{ localStorage.setItem(fk, String(Date.now())); }catch(e){} if(!bg) setVoiceNote(""); return head; }
  const nh = Object.assign({}, head, {segs, aligned:1});
  ghPutBin(path, GeminiTTS.repack(buf, nh), `DRAM 공부 음성 문장 맞춤: ${path.split("/").pop()}`).catch(() => {});
  if(!bg) setVoiceNote("");
  return nh;
}
async function loadOrMake(t, path, h, list, text, bg, onSeg, force){
  if(!force) try{ const buf = await ghGetBin(path, binValid(h)); if(buf){ const u = GeminiTTS.unpack(buf); if(u.head.h === h){ const hd = await fixCuts(path, buf, u.head, u.pcm, list, bg); if(onSeg) onSeg(hd, u.pcm); return "cached"; } } }catch(e){}
  if(!gem.key) throw Object.assign(new Error("no key"), {code:"key"});
  if(quotaBlocked()) throw Object.assign(new Error("quota"), {code:"quota"});
  if(!bg) setVoiceNote(`🎙 ${t.n} 선생님 목소리를 만드는 중… (처음 한 번만, 수십 초)`);
  const r = await GeminiTTS.synth({key:gem.key, voice:t.lv, style:styleOf(t), text});
  const segs = list.length > 1 ? GeminiTTS.split(r.pcm, r.sr, list.map(x => GeminiTTS.weight(sayify(x.t)))) : [[0, r.pcm.length]];
  const head = {v:VOICE_V, h, voice:t.lv, model:r.model, sr:r.sr, keys:list.map(x => x.k), segs};
  const bytes = GeminiTTS.pack(head, r.pcm), u = GeminiTTS.unpack(bytes.buffer);
  const hd = await fixCuts(path, bytes.buffer, head, u.pcm, list, bg);   // 저장 전에 귀로 확인해 자르는 위치를 바로잡음
  await ghPutBin(path, hd === head ? bytes : GeminiTTS.repack(bytes.buffer, hd), `DRAM 공부 음성: ${path.split("/").pop()} (${t.lv})`).catch(() => {});
  if(onSeg) onSeg(hd, u.pcm);
  return "made";
}
function voiceJobs(c, t){
  const style = styleOf(t), voice = t.lv, bl = blocks(c), jobs = [], g = greeting();
  if(g) jobs.push({greet:true, g, voice, style});
  for(const part of ["A", "B"]){ const list = bl[part];
    jobs.push({path:audioPath(voice, c.id, part), h:hash(VOICE_V + style + voice + list.map(x => x.k + x.t).join("|")), list, text:list.map(x => sayify(x.t)).join("\n\n")}); }
  return jobs;
}
async function prepareVoice(c, force){
  if(EN()) return;   // 영어는 목소리를 만들지 않음 (토큰 0)
  if(!window.GeminiTTS || MODE !== "site") return;
  const t = TT();
  if(!force && AV.id === c.id && AV.voice === t.lv && (AV.pending || Object.keys(AV.segs).length)) return AV.busy;
  AV = {id:c.id, voice:t.lv, segs:{}, busy:null, msg:"", pending:true};
  const my = AV;
  my.busy = (async () => {
    try{
      for(const j of voiceJobs(c, t)){
        if(j.greet){ await loadGreeting(t, j, my); if(my !== AV) return; await loadBack(t, j, my); if(my !== AV) return; continue; }
        await loadOrMake(t, j.path, j.h, j.list, j.text, false, (head, pcm) => { if(my === AV) useBlock(j.list, head, pcm); }, force);
        if(my !== AV) return;
      }
      setVoiceNote(`🎙 ${t.n} 선생님 목소리 준비 완료`);
      setTimeout(() => { if(my === AV && AV.msg.includes("준비 완료")) setVoiceNote(""); }, 3000);
    }catch(e){
      if(my === AV){
        const why = e.code === "quota" ? `오늘 구글 목소리 무료 한도(하루 약 10번)를 다 썼어요. ${resetKST() ? resetKST() + " 이후" : "내일"} 이 챕터를 다시 열면 목소리가 만들어져요.` : e.code === "key" ? "Gemini 키가 없어 구글 목소리를 만들 수 없어요." : "구글 목소리를 만들지 못했어요(" + (e.message || "오류") + ").";
        const how = LiveTTS.usable() ? " 지금은 같은 선생님의 보조 AI 목소리(Gemini Live)로 읽어요. 그것도 안 되면 휴대폰 음성으로 바꿔요." : devUsable() ? " 지금은 휴대폰 음성으로 읽어요." : " 이 브라우저에는 한국어 휴대폰 음성이 없어서, 지금은 🔇 자막 모드(읽는 속도로 넘어감)로 진행해요.";
        setVoiceNote(why + how); banner("🔇 " + why + how);
      }
    }finally{ my.pending = false; }
  })();
  return my.busy;
}
/* 첫인사: 예전처럼 시간대별 파일이 있으면 그걸 쓰고, 없으면 모든 인사(시간대 4 + 명절 9)를 한 번에 만들어 greet-all.bin 하나로 저장 */
async function loadGreeting(t, j, my){
  const g = j.g, put = (f32, sr) => { if(my === AV) AV.segs.greet = {f32: trimLead(f32, sr), sr}; };
  try{ const gh = hash(VOICE_V + j.style + j.voice + g.text), buf = await ghGetBin(`dram/audio/${j.voice}/greet-${g.key}.bin`, binValid(gh)); if(buf){ const u = GeminiTTS.unpack(buf); if(u.head.h === hash(VOICE_V + j.style + j.voice + g.text)){ put(u.pcm, u.head.sr); return; } } }catch(e){}
  const all = Occasion.koAll("Edward", t.n), list = all.map(x => ({k:"g_" + x.key, t:x.text}));
  const h = hash(VOICE_V + j.style + j.voice + list.map(x => x.k + x.t).join("|"));
  let head = null, pcm = null;
  await loadOrMake(t, `dram/audio/${j.voice}/greet-all.bin`, h, list, list.map(x => sayify(x.t)).join("\n\n"), false, (hd, p) => { head = hd; pcm = p; }).catch(() => {});
  if(head){ const i = list.findIndex(x => x.k === "g_" + g.key); const [a, b] = head.segs[i] || [0, 0]; if(b > a) put(pcm.subarray(a, b), head.sr); }
}
/* 다시 왔을 때 인사 3가지(1시간 안 / 같은 날 / 이어 듣기 안내)를 한 번에 만들어 greet-back.bin 하나로 */
const backTexts = n => [
  {k:"back_soon", t:`Edward님, 다시 오셨네요? 반가워요! ${n}예요. 아까 멈춘 곳부터 이어서 할게요.`},
  {k:"back_today", t:`Edward님, 또 오셨네요! 오늘 두 번째 공부시네요. 정말 열심이세요. 멈춘 곳부터 이어서 해 볼까요?`},
  {k:"resume", t:`지난번에 멈춘 곳부터 이어서 들어 볼게요.`}];
async function loadBack(t, j, my){
  const list = backTexts(t.n), h = hash(VOICE_V + j.style + j.voice + list.map(x => x.k + x.t).join("|"));
  await loadOrMake(t, `dram/audio/${j.voice}/greet-back.bin`, h, list, list.map(x => sayify(x.t)).join("\n\n"), false, (hd, p) => { if(my === AV) useBlock(list, hd, p); }).catch(() => {});
}
/* 이번 방문의 첫인사 고르기 (한 번 방문에 한 번만) */
let helloDone = false;
const kstDate = () => window.Occasion ? Occasion.now().date : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function pickHello(resuming){
  const gap = Date.now() - (st.lastSeen || 0), sameDay = st.lastDay === kstDate(), n = TT().n, b = Object.fromEntries(backTexts(n).map(x => [x.k, x.t]));
  if(st.lastSeen && gap < 3600e3) return [{k:"back_soon", t:b.back_soon}];
  if(st.lastSeen && sameDay) return [{k:"back_today", t:b.back_today}];
  const g = greeting(); const out = g ? [{k:"greet", t:g.text}] : [];
  if(resuming) out.push({k:"resume", t:b.resume});
  return out;
}
function touch(){ st.lastSeen = Date.now(); st.lastDay = kstDate(); save(); }
let prefetching = false;
/* ③ 다음 챕터 목소리를 미리 내려받아 휴대폰에 보관 (새로 만들지는 않음 · 한도 0) */
let aheadBusy = false;
async function downloadAhead(c){
  if(aheadBusy || !c || MODE !== "site" || !window.GeminiTTS) return; aheadBusy = true;
  try{ const t = TT(); for(const j of voiceJobs(c, t).filter(j => !j.greet)){ if(c !== nextCh()) break; await ghGetBin(j.path, binValid(j.h)).catch(() => {}); await sleep(300); } }catch(e){}
  aheadBusy = false;
}
const nextCh = () => cur ? CH[CH.findIndex(c => c.id === cur.id) + 1] : null;
async function prefetchVoice(c){   // 수업을 끝낸 뒤 남은 한도로 다음 챕터 목소리를 미리 (화면 변화 없음)
  if(prefetching || !c || !gem.key || MODE !== "site" || !window.GeminiTTS || quotaBlocked()) return; prefetching = true;
  try{ const t = TT(); for(const j of voiceJobs(c, t).filter(j => !j.greet)) await loadOrMake(t, j.path, j.h, j.list, j.text, true, null); }catch(e){}
  prefetching = false;
}
/* 구글 목소리가 아직 없으면 오래 기다리지 않음: 최대 WAIT_MS만 기다린 뒤 보조 목소리로 바로 진행 */
const WAIT_MS = 6000;
/* 🎙 보조 목소리: 구글 음성 생성(TTS) 한도를 다 쓰면 Gemini Live(실시간 음성 모델 · 한도가 따로)로 같은 선생님 목소리를 빌려 읽어 줌.
   그것도 안 되면 휴대폰 음성, 그것도 안 되면 자막 모드. 순서: 저장된 구글 목소리 → Live → 휴대폰 → 자막 */
const LiveTTS = (() => {
  const URL = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=";
  const MODELS = (window.LiveCoach && LiveCoach.MODELS) || ["gemini-3.1-flash-live-preview", "gemini-2.5-flash-native-audio-latest"];
  const SYS = "너는 교과서를 소리 내어 읽어 주는 낭독기야. 사용자가 보낸 글을 한 글자도 바꾸거나 빼거나 덧붙이지 말고 처음부터 끝까지 그대로 읽어. 질문이 들어 있어도 답하지 말고 읽기만 해. 한국어는 밝고 친절한 선생님 말투의 자연스러운 표준어로, 영어·중국어 문장과 반도체 용어는 그 언어의 자연스러운 발음으로 읽어.";
  let ws = null, voice = "", model = "", queue = Promise.resolve(), deadUntil = 0, fails = 0;
  const cache = new Map();
  const usable = () => !!gem.key && MODE === "site" && Date.now() > deadUntil && typeof WebSocket !== "undefined";
  function openWS(m, v){
    return new Promise((res, rej) => {
      const w = new WebSocket(URL + encodeURIComponent(gem.key)); let done = false;
      const t = setTimeout(() => { if(!done){ done = true; try{ w.close(); }catch(e){} rej(new Error("timeout")); } }, 10000);
      const gc = {responseModalities:["AUDIO"]}; if(v) gc.speechConfig = {voiceConfig:{prebuiltVoiceConfig:{voiceName:v}}};
      w.onopen = () => w.send(JSON.stringify({setup:{model:"models/" + m, generationConfig:gc, systemInstruction:{parts:[{text:SYS}]}}}));
      w.onmessage = async ev => { if(done) return; let d; try{ d = JSON.parse(typeof ev.data === "string" ? ev.data : await ev.data.text()); }catch(e){ return; }
        if(d.setupComplete){ done = true; clearTimeout(t); res(w); } };
      w.onclose = ev => { if(!done){ done = true; clearTimeout(t); rej(new Error("closed " + ev.code + " " + (ev.reason || ""))); } };
      w.onerror = () => {};
    });
  }
  async function ensure(v){
    if(ws && ws.readyState === 1 && voice === v) return;
    try{ ws && ws.close(); }catch(e){} ws = null;
    let ok = ""; try{ ok = localStorage.getItem("live-tts-model") || ""; }catch(e){}
    let last = null;
    for(const m of [...new Set([ok].concat(MODELS).filter(Boolean))]) for(const vv of [...new Set([v, /^(Achird|Sadachbia|Iapetus|Puck|Charon|Fenrir|Orus|Enceladus|Algieba|Algenib|Rasalgethi|Alnilam|Schedar|Umbriel|Zubenelgenubi|Sadaltager)$/.test(v) ? "Charon" : "Kore"])]){   // 목소리 이름이 거부되면 같은 성별 기본 목소리로 (빈 값이면 남자 Puck이 나와서 안 씀)
      try{ ws = await openWS(m, vv); voice = v; model = m; try{ localStorage.setItem("live-tts-model", m); }catch(e){} ws.addEventListener("close", () => { ws = null; }); return; }
      catch(e){ last = e; if(/quota|exhaust|RESOURCE|1011|429/i.test(e.message)) break; }
    }
    throw last || new Error("live");
  }
  function run(text, v){
    return new Promise(async (res, rej) => {
      try{ await ensure(v); }catch(e){ return rej(e); }
      const chunks = []; let n = 0, done = false;
      const fin = err => { if(done) return; done = true; clearTimeout(to); if(ws) ws.onmessage = null;
        if(err) return rej(err);
        const f = new Float32Array(n); let o = 0; for(const c of chunks){ f.set(c, o); o += c.length; }
        res({f32:f, sr:24000}); };
      const to = setTimeout(() => { try{ ws && ws.close(); }catch(e){} fin(new Error("timeout")); }, 25000);
      ws.onmessage = async ev => { let d; try{ d = JSON.parse(typeof ev.data === "string" ? ev.data : await ev.data.text()); }catch(e){ return; }
        const sc = d.serverContent; if(!sc) return;
        for(const p of ((sc.modelTurn && sc.modelTurn.parts) || [])){ if(p.inlineData && p.inlineData.data){
          const s = atob(p.inlineData.data), i16 = new Int16Array(s.length >> 1);
          for(let i = 0; i < i16.length; i++) i16[i] = (s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8)) << 16 >> 16;
          const f = new Float32Array(i16.length); for(let i = 0; i < f.length; i++) f[i] = i16[i] / 0x8000; chunks.push(f); n += f.length; } }
        if(sc.turnComplete || sc.generationComplete) fin(); };
      ws.addEventListener("close", ev => fin(new Error("closed " + ev.code + " " + (ev.reason || ""))), {once:true});
      ws.send(JSON.stringify({clientContent:{turns:[{role:"user", parts:[{text:"아래 글을 그대로 소리 내어 읽어 주세요.\n\n" + text}]}], turnComplete:true}}));
    });
  }
  function get(text, v){
    const key = v + "|" + text;
    if(cache.has(key)) return cache.get(key);
    const p = (queue = queue.catch(() => {}).then(() => run(text, v))).then(r => {
      if(!r || r.f32.length < 2400) throw new Error("empty");   // 0.1초도 안 되면 실패로 봄
      fails = 0; return r;
    }).catch(e => { cache.delete(key); fails++;
      if(/quota|exhaust|RESOURCE|1011|429/i.test(e.message) || fails >= 3) deadUntil = Date.now() + (fails >= 3 ? 10 * 60e3 : 6 * 3600e3);
      throw e; });
    cache.set(key, p); if(cache.size > 24) cache.delete(cache.keys().next().value);
    return p;
  }
  return {usable, get, warm:v => { if(usable()) queue = queue.catch(() => {}).then(() => ensure(v)).catch(() => {}); }, prefetch:(t, v) => { if(usable() && t) get(t, v).catch(() => {}); }, model:() => model};
})();
const liveText = text => sayify(text);

async function playPCM(text, r, tag){
  Buf.stop(); hush(); setS("speak"); if(tag) $("#stateTx").textContent = tag;
  if(talker && talker.setLevelSource) talker.setLevelSource(GeminiTTS.level);
  spkStart(text, r.f32.length / r.sr * 1000 / (st.rate || 1));
  await GeminiTTS.play(r.f32, r.sr, st.rate || 1); spkEnd();
  if(talker && talker.setLevelSource) talker.setLevelSource(null);
}
async function sayBackup(text){
  const my = runId;
  if(!EN() && LiveTTS.usable() && window.GeminiTTS){   // 영어는 Gemini Live(토큰) 대신 휴대폰 음성·자막만
    setS("think"); $("#stateTx").textContent = EN() ? `🎙 ${TT().n} is getting ready…` : `🎙 ${TT().n} 선생님 보조 목소리 준비 중…`;
    try{
      const r = await Promise.race([LiveTTS.get(liveText(text), TT().lv), sleep(14000).then(() => { throw new Error("slow"); })]);
      if(my !== runId) return;
      return playPCM(text, r, EN() ? `🎙 ${TT().n} · AI voice (backup)` : `🎙 ${TT().n} 선생님 강의 중 · 보조 AI 목소리`);
    }catch(e){ if(my !== runId) return; }
  }
  if(devUsable()){ const ok = await speak(text, EN() ? "en-US" : undefined); if(my !== runId || ok) return; }
  // 🔇 자막 모드: 소리 없이 읽는 속도로 기다렸다 넘어감
  const until = Date.now() + 1500 + (EN() ? String(text).length * 60 : sayify(text).length * 120) / (st.rate || 1); Buf.stop(); spkStart(text, until - Date.now());
  setS("speak"); $("#stateTx").textContent = EN() ? "🔇 Subtitles only" : "🔇 자막 모드 · 읽는 속도로 넘어가요";
  while(Date.now() < until && my === runId) await sleep(200);
  spkEnd();
}
async function say(k, text){
  Buf.start();
  if(EN()) return sayBackup(text);
  if(AV.pending && !AV.segs[k] && !AV.gaveUp && AV.id === (cur && cur.id)){
    const my = runId, t0 = Date.now(); setS("think");
    while(AV.pending && !AV.segs[k] && my === runId && Date.now() - t0 < WAIT_MS){
      $("#stateTx").textContent = `🎙 ${TT().n} 선생님 목소리 준비 중… ${Math.round((Date.now() - t0) / 1000)}초`;
      await sleep(400); }
    if(my !== runId) return;
    if(!AV.segs[k] && AV.pending){ AV.gaveUp = true; note("구글 목소리는 뒤에서 만드는 중이에요 · 지금은 보조 목소리로 먼저 읽어요"); }
  }
  const seg = AV.id === (cur && cur.id) && AV.voice === TT().lv ? AV.segs[k] : null;
  if(seg && window.GeminiTTS) return playPCM(text, seg, "");
  return sayBackup(text);
}
/* 다음 문장을 미리 보조 목소리로 만들어 두기 (저장된 구글 목소리가 없을 때만) */
function prefetchNext(){
  const n = steps[si + 1]; if(!n) return;
  const t = n.say || "";
  if(!t) return;
  if(!EN() && AV.id === (cur && cur.id) && AV.segs[n.k || ("q" + n.i)]) return;
  if(!EN() && AV.pending && !AV.gaveUp) return;
  LiveTTS.prefetch(liveText(t), TT().lv);
}

/* ---- 강의 진행 ---- */
let cur = null, steps = [], si = 0, playing = false, runId = 0, score = 0, wrongNow = [], qDone = {}, t0 = 0, tick = null;
const greeting = () => window.Occasion ? Occasion.koHello("Edward", TT().n) : null;
const batSay = (b, i) => EN() ? (i ? "" : "Now, LPDDR5X versus LPDDR6! ") + `${b.topic}. LPDDR5X: ${b.lp5x}. LPDDR6: ${b.lp6}. ${b.say}` : (i ? "" : "자, LPDDR5X와 LPDDR6의 한판 승부! ") + `${b.topic}. LPDDR5X는 ${b.lp5x}, LPDDR6는 ${b.lp6}. ${b.say}`;
function build(c){
  const s = [{t:"hook", k:"hook", say:c.hook}];
  (c.lecture || []).forEach((x, i) => s.push({t:"lec", k:"lec" + i, say:x}));
  (c.battle || []).forEach((b, i) => s.push({t:"bat", b, k:"bat" + i, say:batSay(b, i)}));
  if(c.detective) s.push({t:"det", k:"det", say:(EN() ? "Spec detective mission! " : "스펙 탐정 미션! ") + c.detective.mission});
  s.push({t:"say", k:"qintro", say:EN() ? "Now let's check with a quiz. Tap the right answer." : "이제 퀴즈로 확인해 볼까요? 정답을 눌러 주세요."});
  (c.quiz || []).forEach((q, i) => s.push({t:"quiz", q, i}));
  if(c.tm) s.push({t:"tm", k:"tm", say:EN() ? "Today's TM line! Try saying this to a customer. " + (c.tm.en || c.tm.ko) : "오늘의 TM 한마디! 고객에게 이렇게 말해 보세요. " + c.tm.ko});
  s.push({t:"end"});
  return s;
}
/* 주차+챕터 고르기를 하나로 (2026-12-07, Bio와 같은 펼침 목록): 칩 대신 한 줄 + 진도 막대 */
let selOpen = false, openW = null, genMsg = "";
const pctOf = (d, n) => n ? Math.round(d / n * 100) : 0;
const pbar = (p, cls) => `<i class="pb${cls ? " " + cls : ""}"><b style="width:${p}%"></b></i>`;
const chName = c => `W${c.week}·D${c.day} ${c.title}`;
function renderScenes(){
  const wk = [...new Set((DATA.weeks || []).map(w => w.week).concat((DATA.upcoming || []).map(u => u.week)))].sort((a, b) => a - b);
  const W = wk.map(n => { const cs = CH.filter(c => c.week === n), d = cs.filter(c => st.done[c.id]).length, i = weekInfo(n); return {w:n, t:i.title, plan:i.plan, cs, d, p:pctOf(d, cs.length)}; }).filter(x => x.cs.length || x.t);
  const missing = x => { const have = new Set(x.cs.map(c => c.day)), out = []; for(let d = 1; d <= DAYS; d++) if(!have.has(d)) out.push(d); return x.plan ? out : out.slice(0, 1); };
  const mk = x => missing(x).map(d => `<button class="uch gen" data-w="${x.w}" data-d="${d}" type="button" ${genBusy ? "disabled" : ""}>✨ D${d}${x.plan && x.plan[d - 1] ? " " + esc(x.plan[d - 1]) : ""} · 지금 만들기</button>`).join("");
  const done = CH.filter(c => st.done[c.id]).length, all = pctOf(done, CH.length);
  const curW = W.find(x => cur && x.w === cur.week);
  const mark = c => st.done[c.id] ? "✓ " : (cur && cur.id === c.id ? "▶ " : "");
  const wName = x => `${x.w}주차${x.t ? " " + x.t : ""}`;
  $("#scenes").innerHTML = `<button class="pick1" id="selBtn" type="button" aria-expanded="${selOpen}"><span class="pk-ic">📚</span><span class="pk-tx">${cur ? esc(chName(cur)) : "챕터 고르기"}</span><span class="pk-ar">${selOpen ? "▴" : "▾"}</span></button>`
    + `<div class="allp"><span>전체 진도 <b>${done}/${CH.length}</b> · ${all}%</span>${pbar(all)}${curW ? `<small>${curW.w}주차 ${curW.d}/${curW.cs.length}</small>` : ""}</div>`
    + (selOpen ? `<div class="ulist">${W.map(x => `<div class="ui${x.w === openW ? " open" : ""}"><button class="uh" data-w="${x.w}" type="button"><span>${esc(wName(x))}</span><small>${x.cs.length < DAYS ? `${x.cs.length ? x.d + "/" + x.cs.length + " · " : ""}준비 중 ${x.cs.length}/${DAYS}` : x.d + "/" + x.cs.length}</small>${pbar(x.p, "sm")}</button>${x.w === openW ? `<div class="uc">${x.cs.map(c => `<button class="uch${st.done[c.id] ? " done" : ""}${cur && cur.id === c.id ? " now" : ""}" data-id="${esc(c.id)}" type="button">${mark(c)}D${c.day} ${esc(c.title)}</button>`).join("")}${mk(x)}</div>` : ""}</div>`).join("")}</div>` : "") + (genMsg ? `<p class="small genmsg">${esc(genMsg)}</p>` : "");
  $("#selBtn").addEventListener("click", () => { selOpen = !selOpen; openW = cur ? cur.week : (W[0] && W[0].w); renderScenes(); });
  document.querySelectorAll("#scenes .uh").forEach(b => b.addEventListener("click", () => { openW = openW === +b.dataset.w ? null : +b.dataset.w; renderScenes(); }));
  document.querySelectorAll("#scenes .uch:not(.gen)").forEach(b => b.addEventListener("click", () => { selOpen = false; pick(b.dataset.id); }));
  document.querySelectorAll("#scenes .uch.gen").forEach(b => b.addEventListener("click", () => genChapter(+b.dataset.w, +b.dataset.d)));
  $("#quota").hidden = true;
  $("#progBox").innerHTML = `<div class="prog">${CH.map(c => `<div><b>W${c.week}·D${c.day} ${esc(c.title)}</b><span>${st.done[c.id] ? st.done[c.id].best + "점" : "아직"}</span></div>`).join("")}${(DATA.upcoming || []).map(u => `<div><b>W${u.week} ${esc(u.title)}</b><button class="mini pgen" data-w="${u.week}" type="button">✨ 만들기</button></div>`).join("")}</div>`;
  document.querySelectorAll("#progBox .pgen").forEach(b => b.addEventListener("click", () => { selOpen = true; openW = +b.dataset.w; renderScenes(); $("#scenes").scrollIntoView({behavior:"smooth", block:"start"}); }));
}
function pick(id){
  stop(true);
  cur = loc(CH.find(c => c.id === id) || CH[0]); if(!cur) return;
  steps = build(cur); si = 0; score = 0; wrongNow = []; qDone = {}; qa = [];
  hist = []; addLine("t", `W${cur.week}·D${cur.day} ${cur.title} — ${cur.sub} (약 ${cur.min}분)`, true);
  $("#fixes").innerHTML = ""; $("#report").classList.remove("on");
  $("#srcNote").textContent = cur.src ? "근거: " + cur.src : "";
  $("#subline").textContent = `${cur.title} · ${TT().n} 선생님`;
  const ps = (st.pos || {})[cur.id];
  if(ps > 0 && ps < steps.length - 1 && !st.done[cur.id]){ si = ps; addLine("t", `지난번에 멈춘 곳(${stepLabel(steps[si], si)})부터 이어서 들을 수 있어요. 처음부터 들으려면 진도 막대를 눌러 '오늘의 사건'을 고르세요.`, true); }
  banner(""); renderScenes(); setPlay(); setS("idle");
  const pv = prepareVoice(cur);
  // 이 챕터 목소리를 받은 뒤 다음 챕터 목소리도 미리 받아 둠 / 보조 목소리가 필요할 것 같으면 미리 연결
  Promise.resolve(pv).catch(() => {}).then(() => sleep(4000)).then(() => downloadAhead(nextCh()));
  if(quotaBlocked()) LiveTTS.warm(TT().lv);
}
/* ---- 진도: 막대·단계 지도·이어 듣기 ---- */
function stepLabel(s, i){
  const n = (cur.lecture || []).length;
  return s.t === "greet" ? "인사" : s.t === "hook" ? "오늘의 사건" : s.t === "lec" ? `강의 ${+s.k.slice(3) + 1}/${n}` : s.t === "bat" ? `한판 승부 ${+s.k.slice(3) + 1}` :
    s.t === "det" ? "스펙 탐정" : s.t === "say" ? "퀴즈 안내" : s.t === "quiz" ? `퀴즈 ${s.i + 1}/${cur.quiz.length}` : s.t === "tm" ? "TM 한마디" : "리포트";
}
const GROUP = t => t === "greet" || t === "hook" ? "시작" : t === "lec" ? "강의" : t === "bat" || t === "det" ? "승부 · 탐정" : t === "say" || t === "quiz" ? "퀴즈" : "마무리";
function renderProg(){
  if(!cur || !steps.length) return;
  const i = Math.min(si, steps.length - 1), pct = Math.round(Math.min(si, steps.length - 1) / (steps.length - 1) * 100);
  $("#lprogTx").textContent = `W${cur.week}·D${cur.day} ${cur.title} · ${stepLabel(steps[i], i)} · ${pct}%  ▾`;
  $("#lprogBar").style.width = pct + "%";
  if(!$("#lmap").hidden) renderMap();
}
function renderMap(){
  const done = CH.filter(c => st.done[c.id]).length, groups = [];
  steps.forEach((s, i) => { const g = GROUP(s.t); let G = groups.find(x => x.g === g); if(!G){ G = {g, items:[]}; groups.push(G); } G.items.push(i); });
  $("#lmap").innerHTML = `<p class="sum">전체 진도 ${done}/${CH.length} 챕터 완료${done ? " · 평균 " + Math.round(CH.filter(c => st.done[c.id]).reduce((a, c) => a + st.done[c.id].best, 0) / done) + "점" : ""} · 누르면 그 부분부터 들어요</p>`
    + groups.map(G => `<h5>${G.g}</h5><div class="g">${G.items.map(i => `<button type="button" data-i="${i}" class="${i < si ? "done" : ""}${i === Math.min(si, steps.length - 1) ? " now" : ""}">${esc(stepLabel(steps[i], i))}</button>`).join("")}</div>`).join("");
  $("#lmap").querySelectorAll("button").forEach(b => b.addEventListener("click", () => jumpTo(+b.dataset.i)));
}
function jumpTo(i){ if(window.GeminiTTS) GeminiTTS.unlock(); stop(false); si = Math.max(0, Math.min(i, steps.length - 1)); steps.slice(si).forEach(x => { if(x.t === "quiz"){ delete qDone[x.i]; wrongNow = wrongNow.filter(w => w !== x.q); } }); $("#lmap").hidden = true; $("#lprogBtn").setAttribute("aria-expanded", "false"); play(); }
$("#lprogBtn").addEventListener("click", () => { const m = $("#lmap"); m.hidden = !m.hidden; $("#lprogBtn").setAttribute("aria-expanded", String(!m.hidden)); if(!m.hidden) renderMap(); });
function savePos(){ if(!cur) return; st.pos = st.pos || {}; st.pos[cur.id] = si; save(); }
function setPlay(){ renderProg(); const b = $("#playBtn"); b.textContent = playing ? "⏸ 잠깐 멈춤" : (si > 0 && si < steps.length - 1 ? "▶ 이어서 듣기" : "▶ 강의 시작"); b.setAttribute("aria-pressed", playing); }
function startTimer(){ if(tick) return; const base = Date.now(); let off = 0; tick = setInterval(() => { off = Math.floor((Date.now() - base) / 1000); $("#timer").textContent = String(Math.floor(off / 60)).padStart(2, "0") + ":" + String(off % 60).padStart(2, "0"); }, 1000); }
function stop(full){ runId++; playing = false; hush(); if(full){ clearInterval(tick); tick = null; $("#timer").textContent = "00:00"; } setPlay(); }
async function play(){
  if(!cur) return; note(""); if(si >= steps.length){ si = 0; score = 0; wrongNow = []; qDone = {}; }
  playing = true; setPlay(); startTimer(); setFocus(true); const my = ++runId;
  if(!helloDone){ helloDone = true; for(const h of pickHello(si > 0)){ addLine("t", h.t); await say(h.k, h.t); if(my !== runId) return; } touch(); }
  while(playing && my === runId && si < steps.length){
    const s = steps[si];
    if(s.t === "quiz"){ await showQuiz(s, my); return; }
    if(s.t === "end"){ finish(); return; }
    card(s);
    if(s.say){ addLine("t", s.say); prefetchNext(); await say(s.k, s.say); }
    if(my !== runId) return;
    si++; savePos(); renderProg(); touch();
    if(s.t === "det"){ playing = false; setPlay(); setS("pause"); note("🔍 원문에서 찾아보고 ▶ 이어서 듣기를 누르세요"); return; }
    if(!st.auto){ playing = false; setPlay(); setS("pause"); return; }
    await sleep(350);
  }
}
function card(s){
  const f = $("#fixes");
  if(s.t === "hook") f.innerHTML = `<div class="lcard hook"><h4>🚨 오늘의 사건</h4>${esc(s.say)}</div>`;
  else if(s.t === "lec" && !f.querySelector(".lec")) f.innerHTML = `<div class="lcard lec"><h4>📖 ${esc(cur.title)}</h4>${esc(cur.sub)}</div>`;
  else if(s.t === "bat") f.innerHTML = `<div class="lcard"><h4>⚔️ LP5X vs LP6 한판 승부 · ${esc(s.b.topic)}</h4><div class="bt"><div><small>LPDDR5X</small><b>${esc(s.b.lp5x)}</b></div><div><small>LPDDR6</small><b>${esc(s.b.lp6)}</b></div></div><span class="say">${esc(s.b.say)}</span></div>`;
  else if(s.t === "det"){ f.innerHTML = `<div class="lcard"><h4>🔍 스펙 탐정</h4>${esc(cur.detective.mission)}<div class="row"><button class="mini" id="detAns" type="button">정답 보기</button></div><div id="detOut"></div></div>`;
    $("#detAns").addEventListener("click", () => { $("#detOut").textContent = "👉 " + cur.detective.answer; addLine("t", "탐정 정답: " + cur.detective.answer); }); }
  else if(s.t === "tm"){ const m = cur.tm; f.innerHTML = `<div class="lcard tm"><h4>💬 오늘의 TM 한마디</h4><p>${esc(m.ko)}</p><p>🇺🇸 ${esc(m.en)}</p><p>🇨🇳 ${esc(m.zh)}</p><p class="py">${esc(m.py)}</p><div class="row"><button class="mini" id="tmEn" type="button">🔊 English</button><button class="mini" id="tmZh" type="button">🔊 中文</button></div></div>`;
    $("#tmEn").addEventListener("click", () => (AV.segs.tm_en ? say("tm_en", m.en) : speak(m.en, "en-US")).then(() => setS("idle"))); $("#tmZh").addEventListener("click", () => (AV.segs.tm_zh ? say("tm_zh", m.zh) : speak(m.zh, "zh-CN")).then(() => setS("idle"))); }
}
async function showQuiz(s, my){
  const q = s.q, n = cur.quiz.length;
  if(qDone[s.i] !== undefined){ si++; savePos(); return play2(my); }
  $("#fixes").innerHTML = `<div class="lcard"><h4>✏️ 퀴즈 ${s.i + 1} / ${n}</h4>${esc(q.q)}</div><div class="opts">${q.o.map((o, i) => `<button class="qo" data-i="${i}" type="button"><span class="k">${i + 1}</span>${esc(o)}</button>`).join("")}</div>`;
  document.querySelectorAll(".qo").forEach(b => b.addEventListener("click", () => answer(+b.dataset.i)));
  addLine("t", `퀴즈 ${s.i + 1}. ${q.q}`);
  await say("q" + s.i, `퀴즈 ${s.i + 1}번. ${q.q}`);
  if(my === runId){ playing = false; setPlay(); setS("quiz"); }
}
const PRAISE = ["정답이에요! 멋져요.", "딩동댕! 정확해요."];
const wrongTag = q => `아쉬워요. 정답은 ${q.a + 1}번, ${q.o[q.a]}이에요.`;
function play2(my){ if(my === runId){ playing = false; play(); } }
function quizHint(){   // 퀴즈 중 ▶ 를 누르면: 문제를 다시 읽는 대신 답을 고르라고 알려 주고 보기를 깜빡
  note(typeof EN === "function" && EN() ? "👇 Tap one of the answers below (or ⏭ Next to skip)" : "👇 아래 보기 중 하나를 누르면 다음으로 넘어가요 (모르면 ⏭ 다음 = 건너뛰기)");
  document.querySelectorAll(".qo:not(:disabled)").forEach(b => { b.classList.remove("hint"); void b.offsetWidth; b.classList.add("hint"); });
  const o = document.querySelector(".opts"); if(o) o.scrollIntoView({behavior:"smooth", block:"center"});
}
async function answer(i){
  if(window.GeminiTTS) GeminiTTS.unlock();
  const s = steps[si]; if(!s || s.t !== "quiz" || qDone[s.i] !== undefined) return;
  const q = s.q, ok = i === q.a; qDone[s.i] = ok;
  document.querySelectorAll(".qo").forEach(b => { b.disabled = true; const k = +b.dataset.i; if(k === q.a) b.classList.add("ok"); else if(k === i) b.classList.add("no"); });
  addLine("user", `${i + 1}. ${q.o[i]}`);
  if(ok){ score++; st.wrong = st.wrong.filter(w => w.q !== q.q); }
  else { wrongNow.push(q); st.wrong = st.wrong.filter(w => w.q !== q.q).concat([{q:q.q, ans:q.o[q.a], e:q.e, id:cur.id}]).slice(-80); }
  const tag = ok ? PRAISE[s.i % PRAISE.length] : wrongTag(q);
  $("#fixes").insertAdjacentHTML("beforeend", `<div class="lcard res ${ok ? "ok" : "no"}"><b class="tag">${esc(tag)}</b>${esc(q.e)}</div>`);
  addLine("t", tag + " " + q.e);
  si++; savePos(); renderProg();   // 답한 순간 다음 문제로 진도 저장 → 멈췄다 이어 들어도 다음 문제부터
  const my = ++runId; playing = true; setPlay();
  await say((ok ? "ok" : "w") + s.i, tag + " " + q.e); if(my !== runId) return;
  setS("idle"); await sleep(600);
  if(my !== runId) return;
  playing = false; play();
}
function finish(){
  stop(false); setS("idle");
  score = Object.values(qDone).filter(Boolean).length;
  const n = cur.quiz.length, pts = Math.round(score / n * 100), prev = st.done[cur.id];
  st.done[cur.id] = {best: Math.max(pts, prev ? prev.best : 0), last: pts, at: Date.now()}; if(st.pos) delete st.pos[cur.id]; save(true); renderScenes();
  const msg = pts >= 80 ? "훌륭해요! 오늘 내용은 완전히 이해하셨어요." : pts >= 60 ? "좋아요! 틀린 문제만 한 번 더 보면 돼요." : "괜찮아요, 처음엔 다 어려워요. 한 번 더 들으면 훨씬 쉬워져요.";
  const next = CH[CH.indexOf(cur) + 1];
  if(next) setTimeout(() => prefetchVoice(next), 4000);
  setFocus(false); const rep = $("#report"); rep.classList.add("on"); if(window.praiseDance) praiseDance(100, "sophie", `챕터 완료! ${pts}점`);   // DRAM은 한 챕터 끝날 때마다 칭찬춤 (Edward 요청)
  rep.innerHTML = `<h3>📋 오늘의 리포트 · ${esc(cur.title)}</h3><div class="big">${pts}점</div><p class="small">${score} / ${n} 정답 · ${esc(msg)}</p>`
    + (wrongNow.length ? `<h3 style="margin-top:12px">다시 볼 문제</h3><ul class="rl">${wrongNow.map(q => `<li><b>${esc(q.q)}</b><br>정답: ${esc(q.o[q.a])} — <span class="small">${esc(q.e)}</span></li>`).join("")}</ul>` : "")
    + (cur.tm ? `<h3 style="margin-top:12px">오늘의 TM 한마디</h3><p class="small">${esc(cur.tm.en)}<br>${esc(cur.tm.zh)}</p>` : "")
    + `<div class="row">${next ? `<button class="btn pri" id="goNext" type="button">다음 강의: ${esc(next.title)} ▶</button>` : ""}<button class="btn" id="again" type="button">↺ 다시 듣기</button></div>`;
  if(next) $("#goNext").addEventListener("click", () => { pick(next.id); play(); window.scrollTo({top:0, behavior:"smooth"}); });
  $("#again").addEventListener("click", () => { pick(cur.id); play(); });
  const end = `오늘 수업 끝! ${n}문제 중 ${score}문제 맞혀서 ${pts}점이에요. ${msg}`;
  addLine("t", end); say(pts >= 80 ? "end_hi" : pts >= 60 ? "end_mid" : "end_lo", end).then(() => setS("idle"));
  rep.scrollIntoView({behavior:"smooth", block:"start"});
}
let wokeAt = 0;   // 소리를 깨운 그 한 번의 터치가 '멈춤'으로도 처리되지 않게
if(window.GeminiTTS) GeminiTTS.onBlocked = on => { if(on){ $("#stateTx").textContent = "🔈 소리가 잠들었어요 · 화면을 한 번 눌러 주세요"; } else { wokeAt = Date.now(); setS("speak"); } };
/* 집중 화면: 처음 켤 때만, 그리고 폰 크기 화면일 때만 맨 위로. 다음·이전·멈춤 등 단추로는 화면 위치를 바꾸지 않음 */
function setFocus(on){
  const was = document.body.classList.contains("focus");
  document.body.classList.toggle("focus", !!on); $("#focusBtn").textContent = on ? "⤢ 전체 보기" : "⛶ 집중 화면";
  if(on && !was && window.matchMedia("(max-width: 900px)").matches) window.scrollTo(0, 0);
}
$("#focusBtn").addEventListener("click", () => setFocus(!document.body.classList.contains("focus")));
$("#playBtn").addEventListener("click", () => { if(Date.now() - wokeAt < 900) return; if(window.GeminiTTS) GeminiTTS.unlock(); if(playing){ stop(false); setS("pause"); } else { const q = steps[si]; if(q && q.t === "quiz" && document.querySelector(".qo:not(:disabled)")){ quizHint(); return; } play(); } });
$("#orb").addEventListener("click", () => $("#playBtn").click());
$("#prevBtn").addEventListener("click", () => { if(!cur) return; jumpTo(Math.max(0, si - 1)); });
$("#nextBtn").addEventListener("click", () => { if(window.GeminiTTS) GeminiTTS.unlock(); if(!cur) return;
  if(steps[si] && steps[si].t === "quiz"){   // 퀴즈에서 '다음' = 이 문제 건너뛰기 (점수에는 안 넣음) — 예전엔 아무 반응이 없어 멈춘 것처럼 보였음
    const s = steps[si]; if(qDone[s.i] === undefined){ qDone[s.i] = false; wrongNow.push(s.q); addLine("t", (typeof EN === "function" && EN() ? "Skipped. Answer: " : "건너뛰었어요. 정답은 ") + `${s.q.a + 1}. ${s.q.o[s.q.a]}` + (typeof EN === "function" && EN() ? "" : "이에요."), true); }
    stop(false); si++; savePos(); play(); return; } stop(false); if(si < steps.length - 1) si++; play(); });
$("#endBtn").addEventListener("click", () => { if(!cur) return; stop(true); if(si > 0) finish(); });
$("#changeT").addEventListener("click", () => { stop(true); setFocus(false); $("#session").hidden = true; $("#picker").hidden = false; $("#hrPanel").hidden = true; renderTeacher(); loadVoiceReady(); });
$("#backHome").addEventListener("click", () => chooseTeacher(st.homeroom));

/* ---- 글자 질문 ---- */
$("#kb").addEventListener("submit", async e => {
  e.preventDefault(); const inp = $("#kbIn"), text = inp.value.trim(); if(!text) return;
  if(!sample && !gem.key && !secretAll.groqKey && !secretAll.orKey){ addLine("t", "질문에 답하려면 AI 코치 설정에서 Gemini 키를 넣어 주세요. 강의와 퀴즈는 키 없이 계속돼요.", true); return; }
  const wasPlaying = playing; stop(false); inp.value = ""; addLine("user", text); setS("think");
  try{ const ans = await ask(text); addLine("t", ans); await speak(ans); setS(wasPlaying ? "pause" : "idle"); }
  catch(err){ const c = err && err.code; addLine("t", c === "not_granted" ? "AI 사용이 아직 허용되지 않았어요. 다시 보내면 허용 창이 떠요." : c === "rate_limited" ? "질문이 잠시 많았어요. 조금 뒤에 다시 물어봐 주세요." : "앗, 답을 가져오지 못했어요 (" + ((err && err.message) || "오류").slice(0, 80) + "). 잠시 뒤 다시 물어봐 주세요.", true); setS("idle"); }
});

/* ---- 말로 질문 (Gemini Live, 토큰 많이 씀) ---- */
let live = null;
$("#liveBtn").addEventListener("click", async () => {
  const b = $("#liveBtn");
  if(live){ live.stop(); return; }
  stop(false); b.disabled = true; note("연결 중… (말로 질문은 토큰을 많이 써요)");
  let uLine = null, tLine = null;
  try{
    live = await LiveCoach.start({key:gem.key, system: teacherSys(true) + "\n항상 한국어로 말해.", gender:"f", voiceName: TT().lv,
      onUser:(t, fin) => { if(!uLine){ uLine = {role:"user", text:t}; hist.push(uLine); } else uLine.text = t; if(fin) uLine = null; renderHist(); },
      onTeacher:(t, fin) => { if(!tLine){ tLine = {role:"t", text:t}; hist.push(tLine); } else tLine.text = t; if(fin) tLine = null; renderHist(); },
      onLevel: fn => { if(talker && talker.setLevelSource) talker.setLevelSource(fn); },
      onError: m => note(m), onEnd: () => { live = null; b.textContent = "🎙 말로 질문 (실시간)"; b.setAttribute("aria-pressed", "false"); setS("idle"); if(talker && talker.setLevelSource) talker.setLevelSource(null); note(""); }});
    b.textContent = "■ 말로 질문 끝내기"; b.setAttribute("aria-pressed", "true"); setS("listen"); note("말해 보세요. 선생님이 한국어로 답해요.");
  }catch(err){ live = null; note(String(err.message).startsWith("mic") ? "마이크 권한이 필요해요." : "실시간 연결에 실패했어요."); }
  b.disabled = false;
});

/* ---- 시작 ---- */
function openSession(){ $("#picker").hidden = true; $("#session").hidden = false; renderTeacher(); if(!cur && CH.length) pick((CH.find(c => !st.done[c.id]) || CH[0]).id); else renderScenes(); }
/* ⑤ 화면을 처음 누르는 순간 소리 장치를 미리 깨워 둠 (첫 문장이 늦게 나오지 않게) */
document.addEventListener("pointerdown", function warmAudio(){
  document.removeEventListener("pointerdown", warmAudio, true);
  try{ if(window.GeminiTTS) GeminiTTS.unlock(); }catch(e){}
  try{ if(window.speechSynthesis){ speechSynthesis.getVoices(); if(!speechSynthesis.speaking){ const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = EN() ? "en-US" : "ko-KR"; speechSynthesis.speak(u); } } }catch(e){}
}, true);
(function layout(){
  const av = $("#avwrap"), fb = $("#focusBtn"), tm = $("#timer"), vt = $("#vcapT");
  if(av && fb && tm){ const box = document.createElement("div"); box.className = "vtr"; box.appendChild(fb); box.appendChild(tm); av.appendChild(box); }
  if(av && vt){ const box = document.createElement("div"); box.className = "vtl"; av.appendChild(box); box.appendChild(vt);
    const b = document.createElement("button"); b.type = "button"; b.id = "langT"; b.className = "langT"; box.appendChild(b);
    const lab = () => { b.textContent = EN() ? "🌐 한국어로" : "🌐 English"; b.setAttribute("aria-label", EN() ? "한국어로 바꾸기" : "Switch to English (subtitles)"); };
    lab();
    b.addEventListener("click", e => { e.stopPropagation(); st.lang = EN() ? "ko" : "en"; save(true); lab(); switchLang(); });
  }
})();
/* 언어 바꾸기: 지금 위치를 그대로 두고 새 언어로 이어서 (영어는 자막 + 휴대폰 영어 음성, AI 목소리 토큰 0) */
function switchLang(){
  if(!cur) return;
  const was = playing, keep = {si, score, qDone, wrongNow};
  stop(false);
  const raw = CH.find(c => c.id === cur.id) || cur;
  cur = loc(raw); steps = build(cur);
  si = Math.min(keep.si, steps.length - 1); score = keep.score; qDone = keep.qDone; wrongNow = keep.wrongNow;
  $("#subline").textContent = `${cur.title} · ${TT().n}${EN() ? "" : " 선생님"}`;
  addLine("t", EN() ? (cur._en ? "Switched to English subtitles (phone voice, no AI tokens). Continuing from here." : "This lesson's English version isn't ready yet. Continuing in Korean.") : "한국어로 바꿨어요. 여기서부터 이어서 할게요.", true);
  if(!EN()) prepareVoice(cur);
  renderScenes(); setPlay();
  const s = steps[si];
  if(was) play(); else if(s && s.t !== "end" && typeof card === "function") card(s);
}
/* ---- 🌙 밤새 목소리 미리 만들기: 화면이 열려 있는 동안 담임 목소리로 아직 없는 챕터(강의 A·퀴즈 B)를 차례로 만들어 저장 ----
   이미 있는 챕터는 건너뜀(한도 0), 한도를 다 쓰면 풀릴 때까지 기다렸다가 이어서. 한국어만.
   DRAM 우선: 돌아가는 동안 "dram-night-beat"를 남겨 두면 Biology 밤새 만들기는 그동안 기다림 (같은 Gemini 한도) */
const NKEY = "dram-night-on", BEAT = "dram-night-beat";
let night = {on:false, run:0, lock:null};
const beat = v => { try{ v ? localStorage.setItem(BEAT, String(Date.now())) : localStorage.removeItem(BEAT); }catch(e){} };
function nightSet(t){ const n = $("#nightNote"); if(n && t) n.textContent = t; }
async function nightLoop(){
  const my = ++night.run;
  try{ if(navigator.wakeLock) night.lock = await navigator.wakeLock.request("screen"); }catch(e){}
  let made = 0;
  while(night.on && my === night.run){
    beat(true);
    if(EN()){ nightSet("🌙 영어 모드에서는 만들지 않아요. 한국어로 바꾸면 이어서 만들어요."); await sleep(30000); continue; }
    if(!gem.key || !window.GeminiTTS){ nightSet("🌙 Gemini 키가 없어 만들 수 없어요."); await sleep(60000); continue; }
    const t = HR() || TT();
    let todo = null, ready = 0;
    for(const c of CH){
      for(const j of voiceJobs(c, t).filter(j => !j.greet)){
        let ok = false; try{ const buf = await ghGetBin(j.path, binValid(j.h)); if(buf) ok = GeminiTTS.unpack(buf).head.h === j.h; }catch(e){}
        if(!ok){ todo = {c, j}; break; }
      }
      if(todo) break; ready++;
      if(!night.on || my !== night.run) return;
    }
    if(!todo){ nightSet(`🌙 ${t.n} 선생님 목소리로 모든 챕터(${CH.length}개)가 준비됐어요! 이번에 ${made}개 부분을 만들었어요. 이제 Biology 밤새 만들기가 이어서 할 수 있어요.`); break; }
    const pos = `${ready}/${CH.length} 준비됨`;
    if(quotaBlocked()){ nightSet(`🌙 오늘 무료 한도를 다 썼어요 · ${resetKST() || "한도가 풀릴 때"}에 ${todo.c.week}주차 「${todo.c.title}」부터 이어서 만들어요 (${pos}, 이번에 ${made}개 만듦)`); await sleep(5 * 60000); continue; }
    nightSet(`🌙 ${t.n} 선생님 목소리 · ${todo.c.week}주차 「${todo.c.title}」 ${/-B\.bin$/.test(todo.j.path) ? "퀴즈" : "강의"} 만드는 중… (${pos}, 이번에 ${made}개 만듦)`);
    try{ const r = await loadOrMake(t, todo.j.path, todo.j.h, todo.j.list, todo.j.text, true, null); if(r === "made") made++; }
    catch(e){ if(e && e.code === "quota") continue; nightSet("🌙 잠깐 문제가 있어 1분 뒤 다시 시도해요."); await sleep(60000); }
    await sleep(4000);
  }
  if(my === night.run) beat(false);
  try{ if(night.lock) night.lock.release(); }catch(e){} night.lock = null;
  if(my === night.run) loadVoiceReady();
}
function nightToggle(on){
  night.on = on; try{ localStorage.setItem(NKEY, on ? "1" : "0"); }catch(e){}
  const b = $("#nightBtn"); if(b){ b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "■ 밤새 만들기 끄기" : "🌙 밤새 목소리 미리 만들기"; }
  if(on) nightLoop(); else { night.run++; beat(false); nightSet("🌙 꺼져 있어요. 켜 두면 화면이 열려 있는 동안 담임 선생님 목소리로 아직 없는 챕터를 차례로 만들어 저장해요."); }
}
$("#nightBtn") && $("#nightBtn").addEventListener("click", () => { if(MODE !== "site"){ nightSet("정식 버전(마스터 로그인)에서만 쓸 수 있어요."); return; } nightToggle(!night.on); });
document.addEventListener("visibilitychange", async () => { if(night.on && !document.hidden && !night.lock){ try{ if(navigator.wakeLock) night.lock = await navigator.wakeLock.request("screen"); }catch(e){} } });
window.addEventListener("pagehide", () => beat(false));
(async function boot(){
  let inClaude = false;
  for(let i = 0; i < 15; i++){ if(window.claude && typeof window.claude.use === "function"){ inClaude = true; break; } await sleep(100); }
  if(!inClaude){
    if(!isMaster()){ $("#locked").hidden = false; return; }
    try{ const r = await fetch("https://api.github.com/repos/" + encodeURIComponent(auth.owner) + "/english-class-access/contents/master.json?t=" + Date.now(), {headers:Object.assign(ghH(), {Accept:"application/vnd.github.raw"}), cache:"no-store"});
      if(r.ok){ const m = await r.json(); if(m && m.id && m.id !== MASTER_ID){ $("#lockP").textContent = "DRAM 공부방은 마스터 아이디 " + MASTER_ID + " 전용이에요."; $("#locked").hidden = false; return; } } }catch(e){}
    MODE = "site";
  } else MODE = "claude";
  $("#app").hidden = false;
  $("#who").textContent = MODE === "site" ? "마스터 · " + MASTER_ID : "시연 · " + MASTER_ID;
  $("#spdBtn").textContent = (st.rate || 1).toFixed(1) + "×"; $("#hfBtn").setAttribute("aria-pressed", st.auto);
  renderTeacher(); renderVoices();
  if(MODE === "site"){ await pullProgress(); await loadSharedKey(); }
  await loadData(); renderScenes();
  if(MODE === "site"){
    if(!st.homeroom){   // 다른 브라우저에서 처음 열었으면: 목소리가 이미 만들어진 선생님을 담임으로 자동 선택
      await loadVoiceReady();
      const best = TEACHERS.filter(t => voiceReady[t.lv] > 0).sort((a, b) => voiceReady[b.lv] - voiceReady[a.lv])[0];
      if(best){ st.homeroom = best.k; st.teacher = best.k; save(); renderTeacher(); }
    }
    if(st.homeroom && !remoteHR) save(true);   // 담임을 진도 파일에도 올려 두어 어느 브라우저에서든 같게
  }
  if(st.homeroom && CH.length) openSession();   // 담임이 있으면 바로 교실로
  else if(!$("#session").hidden && !cur && CH.length) openSession();
  loadVoiceReady();
  if(!CH.length) $("#subline").textContent = "강의를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.";
  if(MODE === "claude"){ sample = await window.claude.use("sample").catch(() => null); }
  $("#liveBtn").hidden = !(MODE === "site" && gem.key && window.LiveCoach);
  try{ if(MODE === "site" && CH.length && localStorage.getItem(NKEY) === "1") nightToggle(true); }catch(e){}
})();
})();
