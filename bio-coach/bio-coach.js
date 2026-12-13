/* Edward AI Coach · 🧬 Biology 공부 (bio-coach/) — Campbell Biology 기초부터, 마스터 로그인으로 사용
   - DRAM 공부(dram-coach)와 같은 구조: 음성 코치 CSS·동영상 선생님·자막·구글 AI 목소리 저장
   - 강의 데이터: 비공개 저장소 english-class-private/bio/ (index.json → c01.json …). 공개 저장소에는 강의 내용이 없음
   - 한 강의: 오늘의 미스터리 → 강의 → 헷갈림 주의 → 암기 꿀팁 → 핵심 용어 → 퀴즈(쉬움·중간·난이도 상 중 선택)
   - 강의·퀴즈 음성: 기기 음성(speechSynthesis, 한국어) → AI 토큰 0
   - 글자 질문: 코치와 같은 Gemini 키(edward-coach-secret-v1) 텍스트 1회 / 말로 질문: Gemini Live (live-coach.js)
   - 진도: 이 기기 + english-class-private/bio/progress.json (다른 기기에서 이어짐) */
(function(){
"use strict";
const $ = s => document.querySelector(s);
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* ---- 교과서 그림 (Campbell 원서 고화질, 비공개 저장소 bio/fig/) ---- */
const figCache = {};
function figUrl(f){
  if(figCache[f.file]) return figCache[f.file];
  figCache[f.file] = (async () => {
    if(window.BIO_DEMO) return (window.BIO_FIG_BASE || "") + f.file;
    const buf = await ghGetBin("bio/" + f.file); if(!buf) throw new Error("no fig");
    return URL.createObjectURL(new Blob([buf], {type:"image/jpeg"}));
  })();
  figCache[f.file].catch(() => { delete figCache[f.file]; });
  return figCache[f.file];
}
const figTitle = f => `📗 교과서 p.${f.page} · Figure ${f.n}`;
function figNote(f, i){
  if(!f.file) return `<div class="nfig ref"><b>${esc(figTitle(f))}</b><span>${EN() ? "Open your textbook to this figure. " : "책에서 이 그림을 펴 보세요. "}${esc(f.ko)}</span></div>`;
  return `<div class="nfig"><button type="button" data-fig="${i}" aria-label="${esc(figTitle(f))} 크게 보기"><img alt="" data-src="${esc(f.file)}"></button><b>${esc(figTitle(f))}</b><span>${esc(f.ko)}</span></div>`;
}
function fillFigs(root){
  (root || document).querySelectorAll("img[data-src]").forEach(img => {
    const f = ((cur && cur.figs) || []).find(x => x.file === img.dataset.src); if(!f) return;
    figUrl(f).then(u => { img.src = u; img.removeAttribute("data-src"); }).catch(() => { img.alt = "그림을 불러오지 못했어요"; });
  });
}
function openFig(f){
  let box = document.getElementById("figbox");
  if(!box){
    box = document.createElement("div"); box.id = "figbox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = `<div class="fbar"><b id="figT"></b><button type="button" id="figZ">🔍 확대</button><button type="button" id="figX">✕ 닫기</button></div><div class="fscroll"><img id="figI" alt=""></div><p id="figK"></p>`;
    document.body.appendChild(box);
    const z = () => { box.classList.toggle("zoom"); document.getElementById("figZ").textContent = box.classList.contains("zoom") ? "↙ 화면에 맞추기" : "🔍 확대"; };
    document.getElementById("figZ").addEventListener("click", z);
    document.getElementById("figI").addEventListener("click", z);
    document.getElementById("figX").addEventListener("click", () => { box.hidden = true; box.classList.remove("zoom"); });
    document.addEventListener("keydown", e => { if(e.key === "Escape") box.hidden = true; });
  }
  box.classList.remove("zoom"); document.getElementById("figZ").textContent = "🔍 확대";
  document.getElementById("figT").textContent = figTitle(f); document.getElementById("figK").textContent = f.ko;
  const img = document.getElementById("figI"); img.removeAttribute("src"); figUrl(f).then(u => { img.src = u; });
  box.hidden = false;
}
const VC = document.documentElement.dataset.vc || "../voice-coach/";
const MASTER_ID = "edward100";

/* ---- 선생님: 음성 코치의 동영상 여자 선생님들 ---- */
const V = (k, v) => ({talk:`${VC}teachers/video/${k}-talk.mp4?v=${v}`, listen:`${VC}teachers/video/${k}-listen.mp4?v=${v}`, poster:`${VC}teachers/video/${k}-poster.jpg?v=${v}`});
const TEACHERS = [
  {k:"sophie", n:"Sophie", d:"우아하고 맑은 목소리", v:V("sophie","s3"), lv:"Erinome", vs:"우아하고 맑고 또렷한"},
  {k:"emma",   n:"Emma",   d:"밝고 청량한 목소리", v:V("emma","hq"), lv:"Zephyr", vs:"밝고 상큼하고 청량한"},
  {k:"clara",  n:"Clara",  d:"부드럽고 차분한 목소리", v:V("clara","hq"), lv:"Despina", vs:"부드럽고 차분하고 고운"},
  {k:"maya",   n:"Maya",   d:"자신감 있는 발표형 목소리", v:V("maya","hq"), lv:"Autonoe", vs:"밝고 자신감 있고 또랑또랑한"},
  {k:"luna",   n:"Luna",   d:"산뜻하고 경쾌한 목소리", v:V("luna","hq"), lv:"Aoede", vs:"산뜻하고 경쾌하고 청량한"},
  {k:"noah",   n:"Noah",   d:"든든한 형 같은 목소리", v:V("noah","hq"), lv:"Achird", vs:"든든하고 친근하고 차분한", m:1},
  {k:"leo",    n:"Leo",    d:"유쾌하고 에너지 넘치는 목소리", v:V("leo","hq"), lv:"Sadachbia", vs:"유쾌하고 활기차고 또렷한", m:1}
];

/* ---- 저장 ---- */
const PUBLIC = !!window.BIO_PUBLIC;   // 무료 시연판(bio-demo/): 로그인·비공개 저장소·AI 키 없이 Ch.1~8, 기기 음성
const LS = PUBLIC ? "bio-demo-v1" : (() => {   // 학생 아이디(예: john.lim)는 이 기기에서도 진도를 따로 — 마스터 진도와 안 섞임
  try{ const a = JSON.parse(localStorage.getItem("eng-class-gh-auth") || "null"); if(a && a.role === "sub" && a.login) return "bio-coach-v1:" + a.login; }catch(e){}
  return "bio-coach-v1"; })();
let st = {done:{}, wrong:[], teacher:"emma", voice:"", rate:1, auto:true, at:0, level:"easy", name:""};
const NAME = () => (st.name || "").trim() || (EN() ? "friend" : "친구");
/* 언어: 강의·자막·퀴즈를 한국어(ko) ↔ 영어(en)로. 영어는 챕터의 enx(영어판)가 있을 때, 기기 영어 음성으로 읽음 */
const EN = () => st.lang === "en";
const T = (ko, en) => EN() ? en : ko;
function loc(c){
  if(!c || !EN() || !c.enx) return c;
  const x = c.enx, fx = x.figs || {};
  return Object.assign({}, c, {title:x.title || c.en, sub:x.sub || c.sub, hook:x.hook || c.hook, lecture:x.lecture || c.lecture, confuse:x.confuse || c.confuse,
    memo:x.memo || c.memo, quiz:x.quiz || c.quiz, figs:(c.figs || []).map(f => Object.assign({}, f, {ko:fx[f.n] || f.ko})), _en:true});
}
try{ Object.assign(st, JSON.parse(localStorage.getItem(LS) || "{}")); }catch(e){}
/* 담임 선생님: 강의 목소리는 담임 한 분으로 (무료 한도 절약). temp = '이번 강의만' 다른 선생님 */
let temp = null;
if(!st.homeroom && (Object.keys(st.done || {}).length || Object.keys(st.pos || {}).length)) st.homeroom = st.teacher;   // 이미 듣던 선생님을 담임으로
const curK = () => temp || st.homeroom || st.teacher;
const TT = () => TEACHERS.find(t => t.k === curK()) || TEACHERS[0];
/* 🎙 강의 목소리 공유: 여자 코치는 모두 Sophie 목소리(Erinome) 파일, 남자 코치는 모두 Noah 목소리(Achird) 파일을 함께 씀
   → 챕터마다 목소리를 한 번만 만들면 됨. 이름이 들어가는 인사는 각자 이름으로 (목소리만 공유) */
const VOICE_OF = {f:"sophie", m:"noah"};
const VT = t => { t = t || TT(); const base = TEACHERS.find(x => x.k === VOICE_OF[t.m ? "m" : "f"]) || t; return base === t ? t : Object.assign({}, base, {k:t.k, n:t.n, d:t.d, v:t.v}); };
const HR = () => TEACHERS.find(t => t.k === st.homeroom);
let voiceReady = {};   // 목소리 이름 → 강의·퀴즈 목소리가 모두 준비된 챕터 수
async function loadVoiceReady(){
  if(MODE !== "site") return;
  await Promise.all(TEACHERS.map(async t => {
    try{ const r = await fetch(ghUrl(privRepo(), "bio/audio/" + t.lv) + "?t=" + Date.now(), {headers:ghH(), cache:"no-store"});
      if(!r.ok){ voiceReady[t.lv] = 0; return; }
      const names = (await r.json()).map(x => x.name), ids = new Set(names.filter(n => /-A\.bin$/.test(n)).map(n => n.slice(0, -6)));
      voiceReady[t.lv] = [...ids].filter(id => names.some(n => n.startsWith(id + "-B"))).length;
    }catch(e){} }));
  if(!$("#picker").hidden) renderTeacher();
}
function chooseTeacher(k){
  const hr = st.homeroom;
  if(!hr || k === hr){ if(!hr){ st.homeroom = k; st.teacher = k; save(true); addLine("t", `${TEACHERS.find(t => t.k === k).n} 선생님이 담임이 됐어요. 강의 목소리는 이 선생님 한 분으로 만들어요.`, true); }
    temp = null; $("#hrPanel").hidden = true; renderTeacher(); openSession(); if(cur) pick(cur.id); return; }
  const t = TEACHERS.find(x => x.k === k), h = HR(), n = voiceReady[VT(t).lv] || 0;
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
const hasBio = () => !!(auth && auth.token && auth.owner && auth.bioToken);   // 마스터가 🧬 Bio 열쇠를 준 계정 (예: john.lim)
const ghH = repo => ({Authorization:"Bearer " + ((repo || privRepo()) === privRepo() && auth.bioToken ? auth.bioToken : auth.token), Accept:"application/vnd.github+json"});
const PROG = () => auth && auth.role === "sub" ? "bio/progress-" + auth.login + ".json" : "bio/progress.json";   // 사람마다 진도 따로
async function ghJSON(repo, path){
  const r = await fetch(ghUrl(repo, path) + "?t=" + Date.now(), {headers:ghH(repo), cache:"no-store"});
  if(r.status === 404) return {data:null, sha:null};
  if(!r.ok) throw new Error("GitHub " + r.status);
  const j = await r.json();
  const txt = new TextDecoder().decode(Uint8Array.from(atob(String(j.content || "").replace(/\s/g, "")), c => c.charCodeAt(0)));
  return {data: JSON.parse(txt), sha: j.sha};
}
let progSha = null;
async function pushProgress(){
  try{
    const g = await ghJSON(privRepo(), PROG()); progSha = g.sha;
    const body = {message:"Biology study progress", content: btoa(unescape(encodeURIComponent(JSON.stringify({done:st.done, wrong:st.wrong.slice(-80), homeroom:st.homeroom || "", level:st.level, name:st.name || "", at:st.at}, null, 1))))};
    if(progSha) body.sha = progSha;
    const r = await fetch(ghUrl(privRepo(), PROG()), {method:"PUT", headers:Object.assign(ghH(), {"Content-Type":"application/json"}), body: JSON.stringify(body)});
    if(r.ok){ progSha = (await r.json()).content.sha; $("#linkState").textContent = "진도 저장됨"; setTimeout(() => { if($("#linkState").textContent === "진도 저장됨") $("#linkState").textContent = ""; }, 2500); }
  }catch(e){}
}
let remoteHR = false;
async function pullProgress(){
  try{ const g = await ghJSON(privRepo(), PROG()); progSha = g.sha;
    remoteHR = !!(g.data && g.data.homeroom);
    if(g.data && (g.data.at || 0) > (st.at || 0)){ st.done = g.data.done || {}; st.wrong = g.data.wrong || []; st.at = g.data.at; if(g.data.homeroom) st.homeroom = g.data.homeroom; if(g.data.level) st.level = g.data.level; if(g.data.name) st.name = g.data.name; try{ localStorage.setItem(LS, JSON.stringify(st)); }catch(e){} }
  }catch(e){}
}

/* ---- 강의 데이터 ---- */
let DATA = {lessons:[], upcoming:[]}, CH = [];
async function loadData(){
  if(window.BIO_DEMO){ DATA = window.BIO_DEMO; }
  else {
    try{
      const idx = (await ghJSON(privRepo(), "bio/index.json")).data || {lessons:[]};
      const ls = await Promise.all((idx.lessons || []).map(l => ghJSON(privRepo(), "bio/" + l.file).then(g => g.data).catch(() => null)));
      DATA = {lessons: ls.filter(Boolean), upcoming: idx.upcoming || [], stage: idx.stage || ""};
      try{ localStorage.setItem("bio-coach-cache", JSON.stringify(DATA)); }catch(e){}
    }catch(e){
      try{ DATA = JSON.parse(localStorage.getItem("bio-coach-cache") || "null") || DATA; }catch(x){}
      note("강의를 불러오지 못해 이 기기에 저장된 사본을 보여 줘요.");
    }
  }
  CH = (DATA.lessons || []).slice().sort((a, b) => a.ch - b.ch);
}
const LV = {easy:"쉬움", mid:"중간", hard:"난이도 상"};
const qs = c => ((c && c.quiz) || {})[st.level] || [];
const LVN = k => EN() ? ({easy:"Easy", mid:"Medium", hard:"Hard"})[k] : LV[k];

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
  if(secretAll.orKey){ try{ return await openAICompat("https://openrouter.ai/api/v1/chat/completions", secretAll.orKey, secretAll.orModel || "meta-llama/llama-3.3-70b-instruct:free", system, msgs, {"HTTP-Referer": location.origin, "X-Title": "Edward Bio Coach"}); }catch(e){ last += " · OpenRouter 실패"; } }
  throw new Error(last || "AI 키가 없어요");
}
function teacherSys(voice){
  const c = cur;
  return `너는 ${TT().n} 선생님이야. 고등학생 ${NAME()}에게 Campbell Biology(원서)를 기초부터 쉽고 재미있게 가르치는 친절한 생물 선생님이야.
가르치는 방식(명강사 벤치마킹): Amoeba Sisters처럼 비유와 유머로 쉽게, Crash Course처럼 일상 속 이야기로 호기심을 열고, Bozeman Science처럼 개념의 큰 그림과 정확한 용어를 짚어 줘.
규칙:
- 한국어로, 중학생도 알아듣게. 도시·택배·레고 같은 비유를 먼저, 그다음 정확한 한국어 용어와 영어 원서 용어(예: 삼투, osmosis)를 함께.
- ${voice ? "말로 하는 대화라서 한 번에 2~4문장만 말해. 기호·표·목록 없이 말로 풀어. 학생이 답하면 맞은 점을 구체적으로 칭찬하고, 틀리면 부담 없이 힌트를 줘." : "답은 4~6문장, 폰 한 화면. 강조 기호는 쓰지 말고 평범한 문장으로."}
- 틀려도 '처음엔 다 헷갈려요'처럼 편하게. 절대 혼내거나 비교하지 마.
- 확실하지 않은 사실은 지어내지 말고 '교과서 해당 Concept에서 같이 확인해 보자'라고 해.
- 생물과 상관없는 질문이면 짧게 답하고 오늘 수업으로 돌아와.
${c ? `\n지금 강의: Campbell Ch.${c.ch} ${c.title} (${c.en}) — ${c.sub}\n강의 내용:\n${[c.hook].concat(c.lecture || []).join("\n")}\n핵심 용어: ${(c.terms || []).map(t => t.en + "=" + t.ko).join(", ")}` : ""}`;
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
let talker = null, hist = [], vcapOn = true, vcapFollow = true;
function face(t){ return `<img src="${esc(VC)}teachers/thumbs/${esc(t.k)}.jpg" alt="">`; }
function renderTeacher(){
  const t = TT(), av = $("#orb");
  $("#call").classList.toggle("vid", !!window.VideoFace);
  if(window.VideoFace && av.dataset.k !== t.k){ if(talker) talker.stop(); av.dataset.k = t.k; talker = new VideoFace(av, t.v); talker.setMode($("#call").dataset.s || "idle"); }
  else if(!window.VideoFace){ av.innerHTML = face(t); }
  $("#chosen").innerHTML = face(t) + `<div><b>${t.k === st.homeroom ? "⭐ 담임 " : ""}${esc(t.n)} 선생님</b><span>${temp ? "이번 강의만 · " : "Biology · "}${esc(t.d)}</span></div>`;
  const h = HR();
  $("#pickTitle").firstChild.textContent = h ? `선생님 바꾸기 · 지금 담임은 ${h.n} 선생님 ` : "담임 선생님을 정해 주세요 ";
  $("#hrNote").hidden = !!h; $("#backHome").hidden = !h;
  $("#tname").innerHTML = `${esc(t.n)} 선생님<span>Campbell Biology · 한국어 강의</span>`;
  $("#teachers").innerHTML = TEACHERS.map(x => { const n = voiceReady[VT(x).lv];
    return `<button class="tc" data-k="${x.k}" aria-pressed="${x.k === t.k}" type="button">${x.k === st.homeroom ? '<span class="hr">⭐ 담임</span>' : ""}${face(x)}<b>${esc(x.n)}</b><span>${esc(x.d)}</span>${n === undefined ? "" : `<span class="vr${n ? "" : " none"}">${n ? `🎙 목소리 준비 ${n}챕터` : "목소리 아직 없음"}</span>`}</button>`; }).join("");
  document.querySelectorAll(".tc").forEach(b => b.addEventListener("click", () => chooseTeacher(b.dataset.k)));
}
const STATE = {idle:"대기 중 · ▶ 강의 시작 또는 선생님 얼굴을 누르세요", speak:"선생님이 강의하는 중", think:"선생님이 생각하는 중", listen:"듣는 중 · 말을 마치면 잠시 멈추세요", quiz:"퀴즈 · 아래에서 답을 고르세요", pause:"잠깐 멈춤 · ▶ 이어서 듣기"};
function setS(s){ $("#call").dataset.s = s === "quiz" || s === "pause" ? "idle" : s; $("#stateTx").textContent = STATE[s] || ""; if(talker) talker.setMode(s === "quiz" || s === "pause" ? "idle" : s); }
function note(t){ $("#linkState").textContent = t || ""; }
function addLine(role, text, sys){ const last = hist[hist.length - 1]; if(last && last.text === text && last.role === role) return; hist.push({role, text, sys}); if(hist.length > 200) hist.shift(); renderHist(); }
function renderHist(){
  const tx = $("#tx");
  tx.innerHTML = hist.map((m, i) => m.fig ? figNote(m.fig, i) : `<p class="${m.role === "user" ? "me" : "t"}${m.sys ? " sys" : ""}">${m.sys ? "" : `<b>${m.role === "user" ? esc(NAME()) : esc(TT().n)}</b>`}${esc(m.text)}</p>`).join("");
  tx.querySelectorAll("[data-fig]").forEach(b => b.addEventListener("click", () => openFig(hist[+b.dataset.fig].fig)));
  fillFigs(tx); tx.scrollTop = tx.scrollHeight; renderVcap();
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
    return `<div class="ln ${m.role === "user" ? "u" : "t"}${k < ls.length - 2 ? " old" : ""}${k === lastT ? " cur" : ""}" data-len="${String(m.text).length}"><b>${m.role === "user" ? (EN() ? "Me" : "나") : esc(TT().n)}</b>${body}</div>`; }).join("");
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
$("#voiceTest").addEventListener("click", () => { if(window.GeminiTTS) GeminiTTS.unlock(); (AV.segs.hook ? say("hook", "") : speak(`안녕, ${NAME()}! 오늘도 같이 생물 공부해 볼까요?`)).then(() => setS("idle")); });
$("#regenVoice").addEventListener("click", () => { if(!cur) return; if(!gem.key){ setVoiceNote("Gemini 키가 있어야 목소리를 만들 수 있어요."); return; } stop(false); prepareVoice(cur, true); });
const SUB = {"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9"};
const sayify0 = t => String(t).replace(/[₀-₉]/g, d => SUB[d]).replace(/ΔG/g, "델타 G").replace(/(\d)\s*°C/g, "$1도").replace(/H⁺/g, "수소 이온").replace(/OH⁻/g, "수산화 이온").replace(/Na⁺/g, "나트륨 이온").replace(/K⁺/g, "칼륨 이온").replace(/Cl⁻/g, "염화 이온").replace(/CO3²⁻/g, "탄산 이온").replace(/[⁺⁻²³]/g, "").replace(/~/g, " 에서 ").replace(/×/g, " 곱하기 ").replace(/→/g, ", ").replace(/[•·]/g, ", ");
/* 화학식·원소 기호는 학계 관례대로 글자를 하나씩 읽음: CHON → 씨에이치오엔, H₂O → 에이치투오, CO₂ → 씨오투, NaCl → 엔에이씨엘
   (영어: C H O N, H 2 O). 단어처럼 '쵼'으로 읽지 않게 */
const ELEM = new Set("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Mn Fe Co Cu Zn I Se".split(" "));
const KOL = {A:"에이",B:"비",C:"씨",D:"디",E:"이",F:"에프",G:"지",H:"에이치",I:"아이",J:"제이",K:"케이",L:"엘",M:"엠",N:"엔",O:"오",P:"피",Q:"큐",R:"알",S:"에스",T:"티",U:"유",V:"브이",W:"더블유",X:"엑스",Y:"와이",Z:"제트"};
const KON = ["", "원", "투", "쓰리", "포", "파이브", "식스", "세븐", "에잇", "나인", "텐", "일레븐", "트웰브"];
function formulaParts(tok){
  const parts = [...String(tok).matchAll(/([A-Z][a-z]?)(\d*)/g)];
  if(!parts.length || parts.map(p => p[0]).join("") !== tok) return null;
  if(!parts.every(p => ELEM.has(p[1]))) return null;
  if(/^(CHON|CHNOPS|CHONPS|CHONP|CHO)$/.test(tok)) return parts;
  if(parts.length < 2 && !parts[0][2]) return null;
  return /\d/.test(tok) || /[a-z]/.test(tok) ? parts : null;
}
const hasFormula = t => (String(t).replace(/[₀-₉]/g, d => SUB[d]).match(/[A-Za-z0-9]+/g) || []).some(w => formulaParts(w));
const koFormula = t => t.replace(/[A-Za-z0-9]+/g, w => { const p = formulaParts(w); if(!p) return w;
  return p.map(x => x[1].toUpperCase().split("").map(ch => KOL[ch] || ch).join("") + (x[2] ? (KON[+x[2]] || x[2]) : "")).join(""); });
const enFormula = t => String(t).replace(/[₀-₉]/g, d => SUB[d]).replace(/[A-Za-z0-9]+/g, w => { const p = formulaParts(w); if(!p) return w;
  return p.map(x => x[1] + (x[2] ? " " + x[2] : "")).join(" "); });
const sayify = t => koFormula(sayify0(t));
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
    const u = new SpeechSynthesisUtterance(lang ? enFormula(text) : sayify(text));
    if(lang){ const v = /^en/i.test(lang) ? enVoice(lang) : voices(lang.slice(0, 2).toLowerCase())[0]; if(v) u.voice = v; u.lang = lang; }
    else { const v = koVoice(); if(v) u.voice = v; u.lang = "ko-KR"; }
    u.rate = st.rate || 1; let done = false, started = false; const fin = () => { if(done) return; done = true; Buf.stop(); spkEnd(); if(utt === u) utt = null; res(started); };
    const said = lang ? enFormula(text) : sayify(text); spkStart(text, 1500 + String(text).length * (lang ? 70 : 180) / (st.rate || 1)); spk.len = said.length;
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
const VOICE_V = 1;
const styleOf = t => `${t.vs} 목소리의 친절한 젊은 ${t.m ? "남자" : "여자"} 생물 선생님이, 고등학생에게 재미있게 설명하듯 밝고 또박또박한 표준 한국어로 읽어 주세요. 영어 과학 용어는 자연스러운 영어 발음으로 읽어 주세요. 문단과 문단 사이에서는 꼭 2초쯤 충분히 쉬어 주세요.`;
const confSay = (x, i) => EN() ? (i ? "One more! " : "Watch out! Many students think this: ") + x.q.replace(/\?$/, "") + "? " + x.fix : (i ? "하나 더! " : "헷갈림 주의! 많은 학생들이 이렇게 생각해요. ") + x.q.replace(/\?$/, "") + "? " + x.fix;
const memoSay = c => T("암기 꿀팁! ", "Memory tip! ") + c.memo;
const QINTRO_KO = "이제 퀴즈로 확인해 볼까요? 난이도를 고르면 시작해요.";
function blocks(c, level){
  const A = [{k:"hook", t:"오늘의 미스터리! " + c.hook}];
  (c.lecture || []).forEach((x, i) => A.push({k:"lec" + i, t:x}));
  (c.confuse || []).forEach((x, i) => A.push({k:"cf" + i, t:confSay(x, i)}));
  if(c.memo) A.push({k:"memo", t:memoSay(c)});
  A.push({k:"terms", t:"오늘의 핵심 용어를 화면에서 한 번 훑어보세요. 원서 읽을 때 바로 보일 거예요."});
  A.push({k:"qintro", t:QINTRO_KO});
  const B = [];
  /* 정답·오답 판정은 B에 넣지 않음(해설이 같은 두 문장이 섞여 자르는 위치가 바뀌면 "틀렸는데 딩동댕"이 됨).
     B = 문제 + 해설만, 판정 멘트는 선생님별 verdict.bin(짧고 서로 다른 6문장)에서 */
  (((c && c.quiz) || {})[level || st.level] || []).forEach((q, i) => { B.push({k:"q" + i, t:`퀴즈 ${i + 1}번. ${q.q}`}); B.push({k:"x" + i, t:q.e}); });
  return {A, B};
}
const hash = s => { let h = 2166136261; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
let AV = {id:"", voice:"", segs:{}, busy:null, msg:""};
const audioPath = (voice, id, part) => `bio/audio/${voice}/${id}-${part}.bin`;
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
const QKEY = "bio-tts-quota-until";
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
  const fk = "bio-align-fail:" + path + ":" + head.h; try{ if(Date.now() - (+localStorage.getItem(fk) || 0) < 864e5) return head; }catch(e){}
  if(!bg) setVoiceNote("🎧 선생님 목소리를 문장별로 맞추는 중… (처음 한 번만)");
  const segs = await Promise.race([GeminiTTS.align({key:gem.key, models:await geminiTextModels(), pcm, sr:head.sr, texts:list.map(x => sayify(x.t))}), sleep(90000).then(() => null)]).catch(() => null);
  if(!segs){ try{ localStorage.setItem(fk, String(Date.now())); }catch(e){} if(!bg) setVoiceNote(""); return head; }
  const nh = Object.assign({}, head, {segs, aligned:1});
  ghPutBin(path, GeminiTTS.repack(buf, nh), `Biology 공부 음성 문장 맞춤: ${path.split("/").pop()}`).catch(() => {});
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
  await ghPutBin(path, hd === head ? bytes : GeminiTTS.repack(bytes.buffer, hd), `Biology 공부 음성: ${path.split("/").pop()} (${t.lv})`).catch(() => {});
  if(onSeg) onSeg(hd, u.pcm);
  return "made";
}
function voiceJobs(c, t, level){
  t = VT(t); level = level || st.level;
  const style = styleOf(t), voice = t.lv, bl = blocks(c, level), jobs = [], g = greeting();
  for(const part of ["A", "B"]){ const list = bl[part];
    jobs.push({path:audioPath(voice, c.id, part === "B" ? "B-" + level : part), h:hash(VOICE_V + style + voice + list.map(x => x.k + x.t + (hasFormula(x.t) ? "~f1" : "")).join("|")), list, text:list.map(x => sayify(x.t)).join("\n\n")}); }
  jobs.push({verdict:true});
  if(g) jobs.push({greet:true, g, voice, style});   // 강의 목소리를 먼저, 인사는 나중에 (인사 때문에 강의가 밀리지 않게)
  return jobs;
}
/* 무료 시연: 이미 만들어 둔 구글 AI 목소리 파일(bio-demo/audio)이 있으면 그대로 받아서 씀 (만들지는 않음 · 토큰 0) */
async function prepareDemoVoice(c){
  const have = (window.BIO_DEMO_AUDIO || {})[VT().lv] || [];
  const jobs = voiceJobs(c, TT()).filter(j => !j.verdict && !j.greet && have.includes(j.path.split("/").pop().replace(/\.bin$/, "")));
  if(!jobs.length) return;
  const t = VT();
  AV = {id:c.id, voice:t.lv, level:st.level, segs:{}, busy:null, msg:"", pending:true};
  const my = AV;
  my.busy = (async () => {
    for(const j of jobs){
      try{
        const url = "audio/" + t.lv + "/" + j.path.split("/").pop() + "?v=1";
        let buf = await BinCache.get(url).catch(() => null);
        if(!buf){ const r = await fetch(url); if(!r.ok) continue; buf = await r.arrayBuffer(); BinCache.put(url, buf).catch(() => {}); }
        const u = GeminiTTS.unpack(buf); if(my !== AV) return;
        if(u.head.h === j.h) useBlock(j.list, u.head, u.pcm); else console.warn("demo voice hash", j.path);
      }catch(e){}
    }
    if(my === AV) my.pending = false;
  })();
  return my.busy;
}
async function prepareVoice(c, force){
  if(EN()) return;
  if(window.GeminiTTS && MODE !== "site" && window.BIO_DEMO_AUDIO) return prepareDemoVoice(c);
  if(!window.GeminiTTS || MODE !== "site") return;
  const t = VT();
  if(!force && AV.id === c.id && AV.voice === t.lv && AV.level === st.level && (AV.pending || Object.keys(AV.segs).length)) return AV.busy;
  AV = {id:c.id, voice:t.lv, level:st.level, segs:{}, busy:null, msg:"", pending:true};
  const my = AV;
  my.busy = (async () => {
    try{
      for(const j of voiceJobs(c, t)){
        if(j.verdict){ await loadVerdict(t, my); if(my !== AV) return; continue; }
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
  try{ const gh = hash(VOICE_V + j.style + j.voice + g.text), buf = await ghGetBin(`bio/audio/${j.voice}/greet-${g.key}.bin`, binValid(gh)); if(buf){ const u = GeminiTTS.unpack(buf); if(u.head.h === hash(VOICE_V + j.style + j.voice + g.text)){ put(u.pcm, u.head.sr); return; } } }catch(e){}
  const all = bioHelloAll(NAME(), t.n), list = all.map(x => ({k:"g_" + x.key, t:x.text}));
  const h = hash(VOICE_V + j.style + j.voice + list.map(x => x.k + x.t).join("|"));
  let head = null, pcm = null;
  await loadOrMake(t, `bio/audio/${j.voice}/greet-all.bin`, h, list, list.map(x => sayify(x.t)).join("\n\n"), false, (hd, p) => { head = hd; pcm = p; }).catch(() => {});
  if(head){ const i = list.findIndex(x => x.k === "g_" + g.key); const [a, b] = head.segs[i] || [0, 0]; if(b > a) put(pcm.subarray(a, b), head.sr); }
}
/* 다시 왔을 때 인사 3가지(1시간 안 / 같은 날 / 이어 듣기 안내)를 한 번에 만들어 greet-back.bin 하나로 */
const backTexts = n => [
  {k:"back_soon", t:`${NAME()}, 다시 왔네요? 반가워요! ${n} 선생님이에요. 아까 멈춘 곳부터 이어서 할게요.`},
  {k:"back_today", t:`${NAME()}, 또 왔네요! 오늘 두 번째 공부예요. 정말 멋져요. 멈춘 곳부터 이어서 해 볼까요?`},
  {k:"resume", t:`지난번에 멈춘 곳부터 이어서 들어 볼게요.`}];
async function loadBack(t, j, my){
  const list = backTexts(t.n), h = hash(VOICE_V + j.style + j.voice + list.map(x => x.k + x.t).join("|"));
  await loadOrMake(t, `bio/audio/${j.voice}/greet-back.bin`, h, list, list.map(x => sayify(x.t)).join("\n\n"), false, (hd, p) => { if(my === AV) useBlock(list, hd, p); }).catch(() => {});
}
/* 이번 방문의 첫인사 고르기 (한 번 방문에 한 번만) */
let helloDone = false;
const kstDate = () => window.Occasion ? Occasion.now().date : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
function pickHello(resuming){
  if(EN()) return [{k:"en_hi", t:`Hi ${NAME()}! I'm ${TT().n}. Today we'll study biology in English. Let's go!`}];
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
  try{ const t = VT(); for(const j of voiceJobs(c, t).filter(j => !j.greet && !j.verdict)){ if(c !== nextCh()) break; await ghGetBin(j.path, binValid(j.h)).catch(() => {}); await sleep(300); } }catch(e){}
  aheadBusy = false;
}
const nextCh = () => cur ? CH[CH.findIndex(c => c.id === cur.id) + 1] : null;
async function prefetchVoice(c){   // 수업을 끝낸 뒤 남은 한도로 다음 챕터 목소리를 미리 (화면 변화 없음)
  if(prefetching || !c || !gem.key || MODE !== "site" || !window.GeminiTTS || quotaBlocked()) return; prefetching = true;
  try{ const t = VT(); for(const j of voiceJobs(c, t).filter(j => !j.greet && !j.verdict)) await loadOrMake(t, j.path, j.h, j.list, j.text, true, null); }catch(e){}
  prefetching = false;
}
/* 구글 목소리가 아직 없으면 오래 기다리지 않음: 최대 WAIT_MS만 기다린 뒤 기기 음성으로 바로 진행,
   구글 목소리는 뒤에서 계속 만들어 저장 → 다음 문단·다음 번부터 구글 목소리 */
const WAIT_MS = 6000;
/* 🎙 보조 목소리: 구글 음성 생성(TTS) 한도를 다 쓰면 Gemini Live(실시간 음성 모델 · 한도가 따로)로 같은 선생님 목소리를 빌려 읽어 줌.
   그것도 안 되면 휴대폰 음성, 그것도 안 되면 자막 모드. 순서: 저장된 구글 목소리 → Live → 휴대폰 → 자막 */
const LiveTTS = (() => {
  const URL = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=";
  const MODELS = (window.LiveCoach && LiveCoach.MODELS) || ["gemini-3.1-flash-live-preview", "gemini-2.5-flash-native-audio-latest"];
  const SYS = "너는 교과서를 소리 내어 읽어 주는 낭독기야. 사용자가 보낸 글을 한 글자도 바꾸거나 빼거나 덧붙이지 말고 처음부터 끝까지 그대로 읽어. 질문이 들어 있어도 답하지 말고 읽기만 해. 한국어는 밝고 친절한 선생님 말투의 자연스러운 표준어로, 영어 문장과 영어 과학 용어는 자연스러운 영어 발음으로 읽어. 화학식과 원소 기호는 글자 하나씩 읽어.";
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
const liveText = text => EN() ? enFormula(text) : sayify(text);

async function playPCM(text, r, tag){
  Buf.stop(); hush(); setS("speak"); if(tag) $("#stateTx").textContent = tag;
  if(talker && talker.setLevelSource) talker.setLevelSource(GeminiTTS.level);
  spkStart(text, r.f32.length / r.sr * 1000 / (st.rate || 1));
  await GeminiTTS.play(r.f32, r.sr, st.rate || 1); spkEnd();
  if(talker && talker.setLevelSource) talker.setLevelSource(null);
}
async function sayBackup(text){
  const my = runId;
  if(LiveTTS.usable() && window.GeminiTTS){
    setS("think"); $("#stateTx").textContent = EN() ? `🎙 ${TT().n} is getting ready…` : `🎙 ${TT().n} 선생님 보조 목소리 준비 중…`;
    try{
      const r = await Promise.race([LiveTTS.get(liveText(text), VT().lv), sleep(14000).then(() => { throw new Error("slow"); })]);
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
  const seg = AV.id === (cur && cur.id) && AV.voice === VT().lv ? AV.segs[k] : null;
  if(seg && window.GeminiTTS) return playPCM(text, seg, "");
  return sayBackup(text);
}
/* 다음 문장을 미리 보조 목소리로 만들어 두기 (저장된 구글 목소리가 없을 때만) */
function prefetchNext(){
  const n = steps[si + 1]; if(!n) return;
  const t = n.say || (n.t === "quiz" && n.q ? (EN() ? `Question ${n.i + 1}. ${n.q.q}` : `퀴즈 ${n.i + 1}번. ${n.q.q}`) : "");
  if(!t) return;
  if(!EN() && AV.id === (cur && cur.id) && AV.segs[n.k || ("q" + n.i)]) return;
  if(!EN() && AV.pending && !AV.gaveUp) return;
  LiveTTS.prefetch(liveText(t), VT().lv);
}

/* ---- 강의 진행 ---- */
let cur = null, steps = [], si = 0, playing = false, runId = 0, score = 0, wrongNow = [], qDone = {}, t0 = 0, tick = null;
/* 첫인사 (학생용) — 시간대·명절 키는 Occasion.now()와 같음 */
function bioHelloTexts(name, n){
  const me = `${n} 선생님이에요.`;
  return {
    seollal:`${name}, 새해 복 많이 받아요! ${me} 떡국 먹고 한 살 더 똑똑해진 기념으로, 오늘은 가볍게 생물 공부해 봐요.`,
    chuseok:`${name}, 즐거운 한가위예요! ${me} 송편처럼 꽉 찬 생물 이야기, 편하게 들어 봐요.`,
    newyear:`${name}, 새해 복 많이 받아요! ${me} 새해 첫 공부, 저랑 신나게 시작해 봐요.`,
    valentine:`${name}, 해피 발렌타인데이! ${me} 오늘은 초콜릿처럼 달콤하고 쉬운 생물 이야기를 준비했어요.`,
    children:`${name}, 오늘은 어린이날이에요! ${me} 오늘은 짧고 재미있게 해 볼게요.`,
    parents:`${name}, 오늘은 어버이날이에요! ${me} 부모님께 고맙다는 말 한마디 하고, 우리는 짧고 굵게 공부해 봐요.`,
    halloween:`${name}, 해피 할로윈! ${me} 오늘은 으스스한 세포 속 이야기를 들려줄게요.`,
    christmas:`${name}, 메리 크리스마스! ${me} 오늘은 선물 같은 생물 이야기를 준비했어요.`,
    yearend:`${name}, 올 한 해 정말 수고 많았어요! ${me} 올해 마지막 공부, 저랑 함께해요.`,
    morning:`${name}, 좋은 아침이에요! ${me} 잘 잤어요? 아침엔 머리가 맑으니까, 오늘 개념 하나 쏙 넣고 가요.`,
    afternoon:`${name}, 안녕! ${me} 점심은 맛있게 먹었어요? 잠깐 쉬는 기분으로 재미있게 공부해 봐요.`,
    evening:`${name}, 오늘 하루도 수고 많았어요! ${me} 피곤하면 편하게 듣기만 해도 괜찮아요. 같이 해 봐요.`,
    night:`${name}, 늦은 시간까지 공부하네요, 대단해요! ${me} 무리하지 말고 오늘은 핵심만 쏙쏙 짚어 줄게요.`
  };
}
function bioHelloAll(name, n){ const H = bioHelloTexts(name, n); return Object.keys(H).map(key => ({key, text:H[key]})); }
const greeting = () => { if(!window.Occasion) return null; const k = Occasion.now().key, H = bioHelloTexts(NAME(), TT().n); return H[k] ? {key:k, text:H[k]} : null; };
function build(c){
  const s = [{t:"hook", k:"hook", say:T("오늘의 미스터리! ", "Today's mystery! ") + c.hook}];
  (c.lecture || []).forEach((x, i) => s.push({t:"lec", k:"lec" + i, i, say:x}));
  (c.confuse || []).forEach((x, i) => s.push({t:"cf", k:"cf" + i, x, say:confSay(x, i)}));
  if(c.memo) s.push({t:"memo", k:"memo", say:memoSay(c)});
  if((c.terms || []).length) s.push({t:"terms", k:"terms", say:T("오늘의 핵심 용어를 화면에서 한 번 훑어보세요. 원서 읽을 때 바로 보일 거예요.", "Take a quick look at today's key terms on the screen. You'll spot them right away in the textbook.")});
  s.push({t:"lvl", k:"qintro", say:T(QINTRO_KO, "Now let's check with a quiz. Pick a level to start.")});
  qs(c).forEach((q, i) => s.push({t:"quiz", q, i}));
  s.push({t:"end"});
  return s;
}
const chLabel = c => `Ch.${c.ch} ${c.title}`;
let viewUnit = "", selOpen = false, openU = null;
/* 단원+챕터 고르기를 하나로 (2026-12-07, Edward 선택 B): 칩 수십 개 대신 펼침 목록 한 줄 + 진도 막대 */
const pctOf = (d, n) => n ? Math.round(d / n * 100) : 0;
const pbar = (p, cls) => `<i class="pb${cls ? " " + cls : ""}"><b style="width:${p}%"></b></i>`;
function renderScenes(){
  const UNITS = [...new Set(CH.map(c => c.unit || ""))];
  const unitOf = c => c && (c.unit || "");
  if(!UNITS.includes(viewUnit)) viewUnit = unitOf(cur) || UNITS[0];
  const UKO = {"1":"1 생명의 화학", "2":"2 세포", "3":"3 유전", "4":"4·5 진화와 다양성", "6":"6 식물", "7":"7 동물의 몸", "8":"8 생태"};
  const uShort = u => { const m = String(u).match(/^Unit (\d+)/); return m ? (UKO[m[1]] || "Unit " + m[1]) : "시작"; };
  const U = UNITS.map(u => { const cs = CH.filter(c => unitOf(c) === u), d = cs.filter(c => st.done[c.id]).length; return {u, cs, d, p:pctOf(d, cs.length)}; });
  const done = CH.filter(c => st.done[c.id]).length, all = pctOf(done, CH.length);
  const curU = U.find(x => x.u === (unitOf(cur) || viewUnit)) || U[0];
  const mark = c => st.done[c.id] ? "✓ " : (cur && cur.id === c.id ? "▶ " : "");
  const overall = `<div class="allp"><span>전체 진도 <b>${done}/${CH.length}</b> · ${all}%</span>${pbar(all)}${curU ? `<small>${esc(uShort(curU.u))} ${curU.d}/${curU.cs.length}</small>` : ""}</div>`;
  const h = `<button class="pick1" id="selBtn" type="button" aria-expanded="${selOpen}"><span class="pk-ic">📚</span><span class="pk-tx">${cur ? esc(chLabel(cur)) : "챕터 고르기"}</span><span class="pk-ar">${selOpen ? "▴" : "▾"}</span></button>` + overall
      + (selOpen ? `<div class="ulist">${U.map(x => `<div class="ui${x.u === openU ? " open" : ""}"><button class="uh" data-u="${esc(x.u)}" type="button"><span>${esc(uShort(x.u))}</span><small>${x.d}/${x.cs.length}</small>${pbar(x.p, "sm")}</button>${x.u === openU ? `<div class="uc">${x.cs.map(c => `<button class="uch${st.done[c.id] ? " done" : ""}${cur && cur.id === c.id ? " now" : ""}" data-id="${esc(c.id)}" type="button">${mark(c)}${esc(chLabel(c))}</button>`).join("")}</div>` : ""}</div>`).join("")}</div>` : "");
  $("#scenes").innerHTML = h;
  const sb = $("#selBtn"); if(sb) sb.addEventListener("click", () => { selOpen = !selOpen; openU = unitOf(cur) || viewUnit; renderScenes(); });
  document.querySelectorAll("#scenes .uh").forEach(b => b.addEventListener("click", () => { openU = openU === b.dataset.u ? null : b.dataset.u; renderScenes(); }));
  document.querySelectorAll("#scenes .uch").forEach(b => b.addEventListener("click", () => { selOpen = false; pick(b.dataset.id); }));
  $("#quota").innerHTML = `퀴즈 ${LV[st.level]}`;
  const lvTx = d => d && d.lv ? Object.keys(LV).filter(k => d.lv[k] !== undefined).map(k => `${LV[k]} ${d.lv[k]}점`).join(" · ") : "아직";
  $("#progBox").innerHTML = `<div class="prog">${CH.map(c => `<div><b>${esc(chLabel(c))}</b><span>${esc(lvTx(st.done[c.id]))}</span></div>`).join("")}${(DATA.upcoming || []).map(u => `<div><b>Ch.${u.ch} ${esc(u.title)}</b><span>준비 중</span></div>`).join("")}</div>`;
  $("#lvlSel").value = st.level;
}
function pick(id){
  stop(true);
  cur = loc(CH.find(c => c.id === id) || CH[0]); if(!cur) return; viewUnit = cur.unit || "";
  if(EN() && !cur._en) setTimeout(() => addLine("t", "This chapter's English version is being prepared. It is shown in Korean for now.", true), 0);
  steps = build(cur); si = 0; score = 0; wrongNow = []; qDone = {}; qa = [];
  hist = []; addLine("t", `${chLabel(cur)} — ${cur.sub} (${T("약 " + cur.min + "분", "about " + cur.min + " min")})`, true);
  $("#fixes").innerHTML = ""; $("#report").classList.remove("on");
  $("#srcNote").textContent = cur.src ? "근거: " + cur.src : "";
  $("#subline").textContent = `${chLabel(cur)} · ${TT().n} 선생님`;
  const ps = (st.pos || {})[cur.id];
  if(ps > 0 && ps < steps.length - 1 && !st.done[cur.id] && steps[ps] && steps[ps].t !== "quiz"){ si = ps; addLine("t", `지난번에 멈춘 곳(${stepLabel(steps[si], si)})부터 이어서 들을 수 있어요. 처음부터 들으려면 진도 막대를 눌러 '오늘의 미스터리'를 고르세요.`, true); }
  banner(""); renderScenes(); setPlay(); setS("idle");
  const pv = prepareVoice(cur);
  // ③ 이 챕터 목소리를 받은 뒤 다음 챕터 목소리도 미리 받아 둠 / ④ 보조 목소리가 필요할 것 같으면 미리 연결
  Promise.resolve(pv).catch(() => {}).then(() => sleep(4000)).then(() => downloadAhead(nextCh()));
  if(EN() || quotaBlocked()) LiveTTS.warm(VT().lv);
}
function setLevel(lv, rebuild){
  if(!LV[lv]) return; st.level = lv; save(true);
  if(cur && rebuild){ const k = steps.findIndex(x => x.t === "lvl"); steps = build(cur); if(k >= 0 && si > k) si = k + 1; qDone = {}; wrongNow = []; score = 0; prepareVoice(cur); }
  renderScenes(); renderProg();
}
/* ---- 진도: 막대·단계 지도·이어 듣기 ---- */
function stepLabel(s, i){
  const n = (cur.lecture || []).length;
  if(EN()) return s.t === "hook" ? "Today's mystery" : s.t === "lec" ? `Lecture ${s.i + 1}/${n}` : s.t === "cf" ? "Watch out" : s.t === "memo" ? "Memory tip" : s.t === "terms" ? "Key terms" :
    s.t === "lvl" ? "Quiz level" : s.t === "quiz" ? `Quiz ${s.i + 1}/${qs(cur).length}` : "Report";
  return s.t === "hook" ? "오늘의 미스터리" : s.t === "lec" ? `강의 ${s.i + 1}/${n}` : s.t === "cf" ? "헷갈림 주의" : s.t === "memo" ? "암기 꿀팁" : s.t === "terms" ? "핵심 용어" :
    s.t === "lvl" ? "퀴즈 난이도" : s.t === "quiz" ? `퀴즈 ${s.i + 1}/${qs(cur).length}` : "리포트";
}
const GROUP = t => t === "hook" ? "시작" : t === "lec" ? "강의" : t === "cf" || t === "memo" || t === "terms" ? "정리" : t === "lvl" || t === "quiz" ? "퀴즈" : "마무리";
function renderProg(){
  if(!cur || !steps.length) return;
  const i = Math.min(si, steps.length - 1), pct = Math.round(i / (steps.length - 1) * 100);
  $("#lprogTx").textContent = `${chLabel(cur)} · ${stepLabel(steps[i], i)} · ${pct}%  ▾`;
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
    if(s.t === "lvl"){ playing = false; setPlay(); setS("quiz"); note("👇 퀴즈 난이도를 골라 주세요"); return; }
    si++; savePos(); renderProg(); touch();
    if(!st.auto){ playing = false; setPlay(); setS("pause"); return; }
    await sleep(350);
  }
}
/* 퀴즈·난이도 카드가 화면 아래에 숨지 않게: 퀴즈 동안은 영상을 줄이고 카드로 스크롤 */
function quizMode(on){
  $("#call").classList.toggle("quizzing", !!on);
  if(on) setTimeout(() => { const f = $("#fixes"); if(f && f.firstElementChild) f.scrollIntoView({behavior:"smooth", block:"center"}); }, 60);
}
function card(s){
  const f = $("#fixes"); quizMode(s.t === "lvl");
  if(s.t === "hook") f.innerHTML = `<div class="lcard hook"><h4>🔎 ${T("오늘의 미스터리", "Today's mystery")}</h4>${esc(cur.hook)}</div>`;
  else if(s.t === "lec"){
    const fg = (cur.figs || []).find(x => x.at === "lec" + s.i);
    f.innerHTML = `<div class="lcard lec"><h4>📖 ${esc(cur.title)} · ${s.i + 1}/${cur.lecture.length}</h4>${fg ? figNote(fg, -1).replace('data-fig="-1"', 'data-figc="1"') : `<span class="say">${esc(cur.sub)}</span>`}</div>`;
    if(fg){ fillFigs(f); const fb = f.querySelector("[data-figc]"); if(fb) fb.addEventListener("click", () => openFig(fg));
      if(!hist.some(m => m.fig === fg)){ hist.push({role:"t", sys:true, text:figTitle(fg), fig:fg}); renderHist(); } }
  }
  else if(s.t === "cf") f.innerHTML = `<div class="lcard warn"><h4>⚠️ ${T("헷갈림 주의", "Watch out")}</h4><p class="myth">❌ ${esc(s.x.q)}</p><p>⭕ ${esc(s.x.fix)}</p></div>`;
  else if(s.t === "memo") f.innerHTML = `<div class="lcard memo"><h4>💡 ${T("암기 꿀팁", "Memory tip")}</h4>${esc(cur.memo)}</div>`;
  else if(s.t === "terms") f.innerHTML = `<div class="lcard"><h4>🔤 ${T("핵심 용어 · Campbell 원서", "Key terms · Campbell")}</h4><div class="terms">${cur.terms.map(t => `<div><b>${esc(t.en)}</b><span>${esc(t.ko)}</span></div>`).join("")}</div></div>`;
  else if(s.t === "lvl"){
    const d = st.done[cur.id], sc = k => d && d.lv && d.lv[k] !== undefined ? ` · 지난 ${d.lv[k]}점` : "";
    f.innerHTML = `<div class="lcard"><h4>✏️ ${T("퀴즈 난이도를 골라요", "Choose a quiz level")}</h4>${T("4문제씩이에요. 처음엔 '쉬움'부터, 다 맞으면 한 단계 올려 보세요.", "4 questions each. Start with Easy, and move up a level when you get them all right.")}</div><div class="lvls">${Object.keys(LV).map(k => `<button class="lvb${k === st.level ? " on" : ""}" data-lv="${k}" type="button"><b>${k === "easy" ? "🌱" : k === "mid" ? "🌿" : "🌳"} ${LVN(k)}</b><span>${EN() ? (k === "easy" ? "Terms and meanings" : k === "mid" ? "Apply to situations" : "Reasoning and calculation") : (k === "easy" ? "용어와 뜻" : k === "mid" ? "상황에 적용" : "원인 추론·계산")}${sc(k)}</span></button>`).join("")}</div>`;
    f.querySelectorAll(".lvb").forEach(b => b.addEventListener("click", () => { if(window.GeminiTTS) GeminiTTS.unlock(); stop(false); setLevel(b.dataset.lv, true); const k = steps.findIndex(x => x.t === "lvl"); si = k + 1; savePos(); addLine("user", `${LV[b.dataset.lv]} 난이도`); play(); }));
  }
}
async function showQuiz(s, my){
  const q = s.q, n = qs(cur).length;
  if(qDone[s.i] !== undefined){ si++; savePos(); return play2(my); }
  quizMode(true);
  $("#fixes").innerHTML = `<div class="lcard"><h4>✏️ ${T("퀴즈", "Quiz")} ${s.i + 1} / ${n} · ${LVN(st.level)}</h4>${esc(q.q)}</div><div class="opts">${q.o.map((o, i) => `<button class="qo" data-i="${i}" type="button"><span class="k">${i + 1}</span>${esc(o)}</button>`).join("")}</div>`;
  document.querySelectorAll(".qo").forEach(b => b.addEventListener("click", () => answer(+b.dataset.i)));
  addLine("t", `${T("퀴즈", "Quiz")} ${s.i + 1}. ${q.q}`);
  await say("q" + s.i, EN() ? `Question ${s.i + 1}. ${q.q}` : `퀴즈 ${s.i + 1}번. ${q.q}`);
  if(my === runId){ playing = false; setPlay(); setS("quiz"); }
}
const PRAISE = ["정답이에요! 멋져요.", "딩동댕! 정확해요."];
/* 받침에 따라 '이에요/예요' (예: 진화예요, 조직이에요) */
const ieyo = w => { const ch = String(w).replace(/[\s)\]]+$/, "").slice(-1), c = ch.charCodeAt(0);
  if(c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 === 0 ? "예요" : "이에요";
  if(/[A-Za-z]/.test(ch)) return /[lmnrLMNR]/.test(ch) ? "이에요" : "예요";
  if(/[0-9]/.test(ch)) return /[2459]/.test(ch) ? "예요" : "이에요";
  return "이에요"; };
const wrongTag = q => `아쉬워요. 정답은 ${q.a + 1}번, ${q.o[q.a]}${ieyo(q.o[q.a])}.`;
const NUMKO = ["1번", "2번", "3번", "4번"];
const VERDICTS = [{k:"v_ok0", t:PRAISE[0]}, {k:"v_ok1", t:PRAISE[1]}].concat(NUMKO.map((n, i) => ({k:"v_no" + (i + 1), t:`아쉬워요. 정답은 ${n}이에요.`})));
/* 마무리 멘트도 공용 파일에 (점수대별 칭찬이 서로 바뀌어 나오지 않게, 서로 다른 문장으로) */
VERDICTS.push({k:"end_hi", t:"오늘 수업 끝! 훌륭해요. 오늘 내용은 완전히 내 것이 됐어요."}, {k:"end_mid", t:"수업 끝! 좋아요. 틀린 문제만 한 번 더 보면 돼요."}, {k:"end_lo", t:"마무리할게요. 괜찮아요, 처음엔 다 헷갈려요. 한 번 더 들으면 훨씬 쉬워져요."});
/* 판정 멘트: 선생님마다 한 번만 만들어 bio/audio/<목소리>/verdict.bin (모든 챕터 공용) */
async function loadVerdict(t, my){
  const style = styleOf(t), h = hash(VOICE_V + "verdict" + style + t.lv + VERDICTS.map(x => x.k + x.t).join("|"));
  await loadOrMake(t, `bio/audio/${t.lv}/verdict.bin`, h, VERDICTS, VERDICTS.map(x => sayify(x.t)).join("\n\n"), false, (hd, p) => { if(my === AV) useBlock(VERDICTS, hd, p); }).catch(() => {});
}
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
  else { wrongNow.push(q); st.wrong = st.wrong.filter(w => w.q !== q.q).concat([{q:q.q, ans:q.o[q.a], e:q.e, id:cur.id, lv:st.level}]).slice(-80); }
  const tag = EN() ? (ok ? ["Correct! Great job.", "Ding-dong! Exactly right."][s.i % 2] : `Not quite. The answer is number ${q.a + 1}, ${q.o[q.a]}.`) : ok ? PRAISE[s.i % PRAISE.length] : wrongTag(q);
  $("#fixes").insertAdjacentHTML("beforeend", `<div class="lcard res ${ok ? "ok" : "no"}"><b class="tag">${esc(tag)}</b>${esc(q.e)}</div>`);
  addLine("t", tag + " " + q.e);
  si++; savePos(); renderProg();
  const my = ++runId; playing = true; setPlay();
  const v = ok ? VERDICTS[s.i % 2] : VERDICTS[2 + q.a];
  await say(v.k, EN() ? (ok ? tag : `Not quite. The answer is number ${q.a + 1}.`) : v.t); if(my !== runId) return;     // 판정(맞음/틀림)은 항상 화면 글자와 같은 멘트
  await say("x" + s.i, q.e); if(my !== runId) return;
  setS("idle"); await sleep(600);
  if(my !== runId) return;
  playing = false; play();
}
function finish(){
  stop(false); setS("idle"); quizMode(false);
  score = Object.values(qDone).filter(Boolean).length;
  const n = qs(cur).length, answered = Object.keys(qDone).length;
  if(!answered){ $("#fixes").innerHTML = `<div class="lcard">퀴즈를 아직 안 풀었어요. 진도 막대에서 '퀴즈 난이도'를 눌러 풀어 보세요.</div>`; return; }
  const pts = Math.round(score / n * 100), prev = st.done[cur.id] || {};
  const lv = Object.assign({}, prev.lv || {}); lv[st.level] = Math.max(pts, lv[st.level] || 0);
  st.done[cur.id] = {best: Math.max(pts, prev.best || 0), last: pts, at: Date.now(), lv}; if(st.pos) delete st.pos[cur.id]; save(true); renderScenes();
  const msg = EN() ? (pts >= 80 ? "Excellent! You've really got today's lesson." : pts >= 60 ? "Nice! Just review the ones you missed." : "That's okay, everyone gets confused at first. One more listen makes it much easier.") : pts >= 80 ? "훌륭해요! 오늘 내용은 완전히 내 것이 됐어요." : pts >= 60 ? "좋아요! 틀린 문제만 한 번 더 보면 돼요." : "괜찮아요, 처음엔 다 헷갈려요. 한 번 더 들으면 훨씬 쉬워져요.";
  const order = Object.keys(LV), up = order[order.indexOf(st.level) + 1];
  const next = CH[CH.findIndex(c => c.id === cur.id) + 1];
  if(next) setTimeout(() => prefetchVoice(next), 4000);
  setFocus(false); const rep = $("#report"); rep.classList.add("on"); if(window.praiseDance) praiseDance(pts, TT().k);
  rep.innerHTML = `<h3>📋 오늘의 리포트 · ${esc(chLabel(cur))} · 퀴즈 ${LV[st.level]}</h3><div class="big">${pts}점</div><p class="small">${score} / ${n} 정답 · ${esc(msg)}</p>`
    + (wrongNow.length ? `<h3 style="margin-top:12px">다시 볼 문제</h3><ul class="rl">${wrongNow.map(q => `<li><b>${esc(q.q)}</b><br>정답: ${esc(q.o[q.a])} — <span class="small">${esc(q.e)}</span></li>`).join("")}</ul>` : "")
    + ((cur.figs || []).length ? `<h3 style="margin-top:12px">📗 교과서에서 다시 보기</h3><p class="small">${cur.figs.map(g => `p.${g.page} Figure ${esc(g.n)}`).join(" · ")}</p>` : "")
    + `<h3 style="margin-top:12px">오늘의 핵심 용어</h3><p class="small">${(cur.terms || []).map(t => esc(t.en) + " = " + esc(t.ko)).join(" · ")}</p>`
    + `<div class="row">${pts >= 75 && up ? `<button class="btn pri" id="goUp" type="button">${LV[up]} 퀴즈 도전 🔥</button>` : ""}${next ? `<button class="btn${pts >= 75 && up ? "" : " pri"}" id="goNext" type="button">다음 강의: ${esc(chLabel(next))} ▶</button>` : ""}<button class="btn" id="retryQ" type="button">↺ 퀴즈 다시 (${LV[st.level]})</button><button class="btn" id="again" type="button">↺ 강의 다시 듣기</button></div>`;
  const toQuiz = lvl => { setLevel(lvl, false); pick(cur.id); si = steps.findIndex(x => x.t === "lvl") + 1; play(); };
  if(up && $("#goUp")) $("#goUp").addEventListener("click", () => toQuiz(up));
  if(next) $("#goNext").addEventListener("click", () => { pick(next.id); play(); window.scrollTo({top:0, behavior:"smooth"}); });
  $("#retryQ").addEventListener("click", () => toQuiz(st.level));
  $("#again").addEventListener("click", () => { pick(cur.id); play(); });
  const end = EN() ? `That's it for today! You got ${score} out of ${n}, so ${pts} points. ${msg}` : `오늘 수업 끝! ${n}문제 중 ${score}문제 맞혀서 ${pts}점이에요. ${msg}`;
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

/* ---- 설정: 학생 이름 · 퀴즈 난이도 ---- */
$("#nameIn").value = st.name || "";
$("#nameIn").addEventListener("change", e => { st.name = e.target.value.trim().slice(0, 12); save(true); $("#who").textContent = (MODE === "site" ? "" : "시연 · ") + "🎓 " + NAME(); renderHist(); if(cur){ AV.id = ""; prepareVoice(cur); } });
$("#lvlSel").addEventListener("change", e => { stop(false); setLevel(e.target.value, true); addLine("t", `퀴즈 난이도를 '${LV[st.level]}'(으)로 바꿨어요.`, true); });

/* ---- 글자 질문 ---- */
$("#kb").addEventListener("submit", async e => {
  e.preventDefault(); const inp = $("#kbIn"), text = inp.value.trim(); if(!text) return;
  if(!sample && !gem.key && !secretAll.groqKey && !secretAll.orKey){ addLine("t", PUBLIC ? "무료 시연판에서는 AI 질문 기능이 꺼져 있어요. 강의와 퀴즈는 그대로 할 수 있어요." : "질문에 답하려면 AI 코치 설정에서 Gemini 키를 넣어 주세요. 강의와 퀴즈는 키 없이 계속돼요.", true); return; }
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
    live = await LiveCoach.start({key:gem.key, system: teacherSys(true) + "\n항상 한국어로 말해.", gender: TT().m ? "m" : "f", voiceName: TT().lv,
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
/* 언어 바꾸기: 멈추지 않고 지금 위치(문단·퀴즈 점수·시간)를 그대로 둔 채 새 언어로 그 문단부터 이어서 */
function switchLang(){
  if(!cur){ return; }
  const was = playing, keep = {si, score, qDone, wrongNow};
  stop(false);                                   // 시간(타이머)은 계속
  const raw = CH.find(c => c.id === cur.id) || cur;
  cur = loc(raw); steps = build(cur);
  si = Math.min(keep.si, steps.length - 1); score = keep.score; qDone = keep.qDone; wrongNow = keep.wrongNow;
  $("#subline").textContent = `${chLabel(cur)} · ${TT().n} ${EN() ? "" : "선생님"}`.trim();
  addLine("t", EN() ? (cur._en ? "Switched to English. Continuing from here." : "This chapter's English version is being prepared. Continuing in Korean.") : "한국어로 바꿨어요. 여기서부터 이어서 할게요.", true);
  if(!EN()) prepareVoice(cur); else LiveTTS.warm(VT().lv);
  renderScenes(); setPlay();
  const s = steps[si];
  if(was || (s && s.t === "quiz" && qDone[s.i] === undefined)){ if(window.GeminiTTS) GeminiTTS.unlock(); play(); }   // 듣던 중이었거나 퀴즈를 풀던 중이면 새 언어로 바로 이어서
  else if(s && s.t !== "end") card(s);
}
/* 화면 배치: 전체 보기·시간 단추를 영상 안 오른쪽 위로, 자막 끄기 옆에 한/EN 단추 */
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
    const lab = () => { b.textContent = EN() ? "🌐 한국어로" : "🌐 English"; b.setAttribute("aria-label", EN() ? "한국어로 바꾸기" : "Switch to English"); };
    lab();
    b.addEventListener("click", e => { e.stopPropagation(); st.lang = EN() ? "ko" : "en"; save(true); lab();
      switchLang(); });
  }
})();

/* ---- 🌙 밤새 목소리 미리 만들기: 화면이 열려 있는 동안 담임 목소리로 다음 챕터들을 차례로 만들어 저장 ----
   이미 있는 챕터는 건너뜀(한도 0), 한도를 다 쓰면 풀릴 때까지 기다렸다가 이어서. 한국어 강의만. */
const NKEY = "bio-night-on";
let night = {on:false, run:0, lock:null};
function nightSet(t){ const n = $("#nightNote"); if(n && t) n.textContent = t; }
async function nightLoop(){
  const my = ++night.run;
  try{ if(navigator.wakeLock) night.lock = await navigator.wakeLock.request("screen"); }catch(e){}
  let made = 0, skipped = 0;
  while(night.on && my === night.run){
    if(EN()){ nightSet("🌙 영어 모드에서는 만들지 않아요. 한국어로 바꾸면 이어서 만들어요."); await sleep(30000); continue; }
    if(!gem.key || !window.GeminiTTS){ nightSet("🌙 Gemini 키가 없어 만들 수 없어요."); await sleep(60000); continue; }
    if(Date.now() - (+localStorage.getItem("dram-night-beat") || 0) < 10 * 60000){ nightSet("🌙 DRAM 밤새 만들기가 먼저 돌고 있어요 (같은 무료 한도). DRAM이 끝나면 여기서 이어서 만들어요."); await sleep(60000); continue; }
    const SO = TEACHERS.find(x => x.k === "sophie"), NO = TEACHERS.find(x => x.k === "noah"), lvls = Object.keys(LV);
    const plan = [[SO, st.level], [NO, st.level]].concat(lvls.filter(l => l !== st.level).flatMap(l => [[SO, l], [NO, l]]));   // ① Sophie 전체 → ② Noah 전체 → ③ 나머지 난이도
    let todo = null;
    for(const [t, lv] of plan){
      for(const c of CH){
        for(const j of voiceJobs(c, t, lv).filter(j => !j.greet && !j.verdict)){
          let ok = false; try{ const buf = await ghGetBin(j.path, binValid(j.h)); if(buf){ const u = GeminiTTS.unpack(buf); ok = u.head.h === j.h; } }catch(e){}
          if(!ok){ todo = {c, j, t, lv}; break; }
        }
        if(todo) break;
        if(!night.on || my !== night.run) return;
      }
      if(todo) break;
    }
    if(!todo){ nightSet(`🌙 Sophie(여자 코치)·Noah(남자 코치) 목소리로 모든 챕터·난이도가 준비됐어요! 이번에 ${made}개 부분을 만들었어요.`); break; }
    if(quotaBlocked()){ nightSet(`🌙 오늘 무료 한도를 다 썼어요 · ${resetKST() || "한도가 풀릴 때"}에 ${todo.t.n} 목소리 ${todo.c.ch}장부터 이어서 만들어요 (이번에 ${made}개 만듦)`); await sleep(5 * 60000); continue; }
    nightSet(`🌙 ${todo.t.n} 목소리(${todo.t.m ? "남자" : "여자"} 코치 공용) · ${todo.c.ch}장 「${todo.c.title}」 ${/-B-/.test(todo.j.path) ? "퀴즈(" + LV[todo.lv] + ")" : "강의"} 만드는 중… (이번에 ${made}개 만듦)`);
    try{ const r = await loadOrMake(VT(todo.t), todo.j.path, todo.j.h, todo.j.list, todo.j.text, true, null); if(r === "made") made++; }
    catch(e){ if(e && e.code === "quota") continue; nightSet("🌙 잠깐 문제가 있어 1분 뒤 다시 시도해요."); await sleep(60000); }
    await sleep(4000);
  }
  try{ if(night.lock) night.lock.release(); }catch(e){} night.lock = null;
}
function nightToggle(on){
  night.on = on; try{ localStorage.setItem(NKEY, on ? "1" : "0"); }catch(e){}
  const b = $("#nightBtn"); if(b){ b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "■ 밤새 만들기 끄기" : "🌙 밤새 목소리 미리 만들기"; }
  if(on) nightLoop(); else { night.run++; nightSet("🌙 꺼져 있어요. 켜 두면 화면이 열려 있는 동안 다음 챕터 목소리를 차례로 만들어 저장해요."); }
}
$("#nightBtn") && $("#nightBtn").addEventListener("click", () => { if(MODE !== "site"){ nightSet("정식 버전(마스터 로그인)에서만 쓸 수 있어요."); return; } nightToggle(!night.on); });
document.addEventListener("visibilitychange", async () => { if(night.on && !document.hidden && !night.lock){ try{ if(navigator.wakeLock) night.lock = await navigator.wakeLock.request("screen"); }catch(e){} } });
(async function boot(){
  let inClaude = false;
  for(let i = 0; i < 15; i++){ if(window.claude && typeof window.claude.use === "function"){ inClaude = true; break; } await sleep(100); }
  if(PUBLIC) MODE = "demo";
  if(PUBLIC) $("#hrNote").textContent = "마음에 드는 선생님을 고르면 바로 교실로 들어가요. 강의는 이 기기의 음성으로 읽어 줘요.";
  if(PUBLIC) document.querySelectorAll("#regenVoice, #aiVoice").forEach(e => { (e.closest(".row") || e).hidden = true; });
  else if(!inClaude){
    if(!isMaster() && !hasBio()){ $("#locked").hidden = false; return; }
    if(isMaster()) try{ const r = await fetch("https://api.github.com/repos/" + encodeURIComponent(auth.owner) + "/english-class-access/contents/master.json?t=" + Date.now(), {headers:Object.assign(ghH(), {Accept:"application/vnd.github.raw"}), cache:"no-store"});
      if(r.ok){ const m = await r.json(); if(m && m.id && m.id !== MASTER_ID){ $("#lockP").textContent = "Biology 공부방은 마스터 아이디 " + MASTER_ID + "로 로그인한 기기에서 쓸 수 있어요."; $("#locked").hidden = false; return; } } }catch(e){}
    MODE = "site";
  } else MODE = "claude";
  $("#app").hidden = false;
  $("#who").textContent = (MODE === "site" ? "" : "무료 시연 · ") + "🎓 " + NAME();
  $("#spdBtn").textContent = (st.rate || 1).toFixed(1) + "×"; $("#hfBtn").setAttribute("aria-pressed", st.auto);
  renderTeacher(); renderVoices();
  if(MODE === "site"){ await pullProgress(); await loadSharedKey(); }
  await loadData(); renderScenes();
  if(MODE === "site"){
    if(!st.homeroom){   // 다른 브라우저에서 처음 열었으면: 목소리가 이미 만들어진 선생님을 담임으로 자동 선택
      await loadVoiceReady();
      const best = TEACHERS.filter(t => voiceReady[VT(t).lv] > 0).sort((a, b) => voiceReady[VT(b).lv] - voiceReady[VT(a).lv])[0];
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
  try{ if(MODE === "site" && localStorage.getItem(NKEY) === "1") nightToggle(true); }catch(e){}
})();
})();
