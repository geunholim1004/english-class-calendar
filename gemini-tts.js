/* GeminiTTS — 구글 AI 목소리(Gemini TTS)로 강의 음성을 만들고, 잘게 나눠 저장·재생
   - 무료 한도가 매우 적어서(하루 수~수십 회) 문장마다 부르지 않고, 여러 문장을 한 번에 만든 뒤 쉼(무음)으로 나눔
   - 저장: IMA ADPCM(4비트) 24kHz → 1분에 약 0.7MB. [4바이트 헤더 길이][헤더 JSON][ADPCM] 한 파일
   - 재생: WebAudio (카카오톡 안 브라우저에서도 됨), 소리 크기를 돌려줘 선생님 입 모양에 씀 */
(function(){
"use strict";
const MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts"];

/* ---- 1) 생성 ---- */
function b64ToBytes(b64){ const s = atob(b64), u = new Uint8Array(s.length); for(let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function bytesToB64(u){ let s = ""; for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function pcmFromAudio(bytes, mime){
  let sr = 24000, off = 0, n;
  if(bytes.length > 44 && bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70){   // "RIFF"
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let p = 12;
    while(p + 8 <= bytes.length){ const id = String.fromCharCode(bytes[p], bytes[p+1], bytes[p+2], bytes[p+3]), sz = dv.getUint32(p + 4, true);
      if(id === "fmt ") sr = dv.getUint32(p + 12, true);
      if(id === "data"){ off = p + 8; n = Math.min(sz, bytes.length - off); break; }
      p += 8 + sz + (sz & 1); }
  } else { const m = /rate=(\d+)/.exec(mime || ""); if(m) sr = +m[1]; }
  if(n === undefined) n = bytes.length - off;
  const dv = new DataView(bytes.buffer, bytes.byteOffset + off, n - (n & 1)), out = new Int16Array(dv.byteLength / 2);
  for(let i = 0; i < out.length; i++) out[i] = dv.getInt16(i * 2, true);
  return {pcm: out, sr};
}
/* 무료 한도는 모델마다 따로 → 한 모델이 바닥나면 다음 모델로 (같은 목소리 이름). 바닥난 모델은 리셋(태평양 자정)까지 건너뜀 */
const XKEY = "gemini-tts-exhausted";
const nextReset = () => { const d = new Date(); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8); if(t <= Date.now()) t += 864e5; return t; };
function exhausted(){ try{ const x = JSON.parse(localStorage.getItem(XKEY) || "{}"), now = Date.now(); Object.keys(x).forEach(k => { if(x[k] <= now) delete x[k]; }); return x; }catch(e){ return {}; } }
function markExhausted(m){ const x = exhausted(); x[m] = nextReset(); try{ localStorage.setItem(XKEY, JSON.stringify(x)); }catch(e){} }
const allExhausted = () => MODELS.every(m => exhausted()[m]);
let goodModel = null;
async function synth(o){   // o: {key, text, voice, style}
  const ex = exhausted();
  const models = (goodModel ? [goodModel].concat(MODELS.filter(m => m !== goodModel)) : MODELS).filter(m => !ex[m]);
  if(!models.length){ const e = new Error("오늘 구글 목소리 무료 사용량을 다 썼어요"); e.code = "quota"; throw e; }
  let last = "", quota = false;
  for(const m of models){
    const bodies = [
      {contents:[{role:"user", parts:[{text:o.text, speech_metadata:{style:o.style}}]}], generationConfig:{responseModalities:["AUDIO"], speechConfig:{voiceConfig:{voice:o.voice}}}},
      {contents:[{role:"user", parts:[{text:o.style + "\n\n" + o.text}]}], generationConfig:{responseModalities:["AUDIO"], speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:o.voice}}}}}
    ];
    for(const body of bodies){
      let r, d;
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 150000);   // 응답이 없으면 2분 30초 뒤 포기
      try{ r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent", {method:"POST", headers:{"content-type":"application/json", "x-goog-api-key":o.key}, body:JSON.stringify(body), signal:ac.signal}); d = await r.json().catch(() => ({})); }
      catch(e){ clearTimeout(tm); last = e.name === "AbortError" ? "응답이 너무 늦어요" : "연결 실패"; if(e.name === "AbortError") break; continue; }
      clearTimeout(tm);
      if(r.status === 429){ markExhausted(m); quota = true; last = "한도"; break; }   // 이 모델은 오늘 끝 → 다음 모델
      if(r.status === 401 || r.status === 403){ const e = new Error("Gemini 키를 확인해 주세요"); e.code = "key"; throw e; }
      if(!r.ok){ last = (d.error && d.error.message) || ("오류 " + r.status); if(r.status === 404){ markExhausted(m); break; } continue; }
      const p = ((((d.candidates || [])[0] || {}).content || {}).parts || []).find(x => x.inlineData && x.inlineData.data);
      if(!p){ last = "소리가 비어 있어요"; continue; }
      goodModel = m;
      const a = pcmFromAudio(b64ToBytes(p.inlineData.data), p.inlineData.mimeType);
      return {pcm: a.pcm, sr: a.sr, model: m};
    }
  }
  if(quota && allExhausted()){ const e = new Error("오늘 구글 목소리 무료 사용량을 다 썼어요"); e.code = "quota"; throw e; }
  throw new Error(last || "목소리를 만들지 못했어요");
}

/* ---- 2) 쉼(무음)으로 문단 나누기 ----
   문단 길이(글자 수로 예상한 시간)에 가장 잘 맞는 쉼 자리들을 동적 계획법으로 고름.
   문장 안의 긴 쉼 하나 때문에 뒤 문단이 전부 한 칸씩 밀리는 일을 막음 */
function split(pcm, sr, weights){
  const N = weights.length; if(N <= 1) return [[0, pcm.length]];
  const fr = Math.round(sr * 0.01), F = Math.floor(pcm.length / fr), rms = new Float32Array(F);
  let mx = 0; for(let f = 0; f < F; f++){ let s = 0; for(let i = f * fr; i < (f + 1) * fr; i++){ const v = pcm[i] / 32768; s += v * v; } rms[f] = Math.sqrt(s / fr); if(rms[f] > mx) mx = rms[f]; }
  const th = Math.max(0.004, mx * 0.045);
  let s0 = 0; while(s0 < F && rms[s0] < th) s0++; let e0 = F - 1; while(e0 > s0 && rms[e0] < th) e0--;
  const runs = [];
  for(let f = s0; f <= e0;){ if(rms[f] < th){ let g = f; while(g <= e0 && rms[g] < th) g++; if(g - f >= 10) runs.push({c:(f + g) / 2, len:g - f}); f = g; } else f++; }
  const tot = weights.reduce((x, y) => x + y, 0), span = Math.max(1, e0 - s0), exp = weights.map(w => w / tot * span);
  const prop = () => { const pts = [0]; let c = s0; for(let i = 0; i < N - 1; i++){ c += exp[i]; pts.push(Math.round(c) * fr); } pts.push(pcm.length); return weights.map((_, i) => [pts[i], pts[i + 1]]); };
  const M = runs.length; if(M < N - 1) return prop();
  const segCost = (d, i) => { const r = Math.log(Math.max(1, d) / exp[i]); return r * r * 2; };
  const bonus = j => -3 * Math.log(runs[j].len);
  // dp[i][j]: i번째 자르기(0부터)를 쉼 j에 했을 때 최소 비용
  let prev = new Float64Array(M).fill(Infinity), back = [];
  for(let j = 0; j < M; j++) prev[j] = segCost(runs[j].c - s0, 0) + bonus(j);
  for(let i = 1; i < N - 1; i++){
    const cur = new Float64Array(M).fill(Infinity), bk = new Int32Array(M).fill(-1);
    for(let j = i; j < M; j++){ for(let k = i - 1; k < j; k++){ if(prev[k] === Infinity) continue; const v = prev[k] + segCost(runs[j].c - runs[k].c, i) + bonus(j); if(v < cur[j]){ cur[j] = v; bk[j] = k; } } }
    back.push(bk); prev = cur;
  }
  let best = -1, bv = Infinity;
  for(let j = N - 2; j < M; j++){ if(prev[j] === Infinity) continue; const v = prev[j] + segCost(e0 - runs[j].c, N - 1); if(v < bv){ bv = v; best = j; } }
  if(best < 0) return prop();
  const idx = [best]; for(let i = N - 3; i >= 0; i--) idx.unshift(back[i][idx[0]]);
  const pts = [0].concat(idx.map(j => Math.round(runs[j].c) * fr), [pcm.length]);
  return weights.map((_, i) => [pts[i], pts[i + 1]]);
}
/* 말하는 시간 추정용 무게: 한글·한자 1, 영문 0.5, 숫자 1.5 (숫자는 한국어로 길게 읽힘) */
function weight(t){ let w = 0; for(const ch of String(t)){ if(/[0-9]/.test(ch)) w += 1.5; else if(/[A-Za-z]/.test(ch)) w += 0.5; else if(/[\uac00-\ud7a3\u4e00-\u9fff]/.test(ch)) w += 1; else if(/[.,!?。，！？]/.test(ch)) w += 1.5; } return Math.max(3, w); }

/* ---- 2b) 귀로 확인해 자르기: Gemini(텍스트 모델)에게 녹음을 들려주고 각 문단의 시작 시각을 받아, 가까운 실제 쉼에 맞춤.
   쉼 길이만으로는 문장 안의 긴 쉼과 문단 사이 쉼을 구별 못 하는 경우가 있어서 (텍스트 한도 사용, 목소리 한도 아님) */
function wav8k(pcm, sr){   // pcm: Float32(-1~1) 또는 Int16
  const isF = pcm instanceof Float32Array, ratio = sr / 8000, n = Math.floor(pcm.length / ratio), buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
  const w = (o, s) => { for(let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); dv.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, 8000, true); dv.setUint32(28, 16000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, n * 2, true);
  for(let i = 0; i < n; i++){ const a = Math.floor(i * ratio), b = Math.min(pcm.length, Math.floor((i + 1) * ratio)); let s = 0; for(let j = a; j < b; j++) s += isF ? pcm[j] : pcm[j] / 32768; const v = s / Math.max(1, b - a); dv.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(v * 32767))), true); }
  return bytesToB64(new Uint8Array(buf));
}
function silences(pcm, sr){
  const isF = pcm instanceof Float32Array, fr = Math.round(sr * 0.01), F = Math.floor(pcm.length / fr), rms = new Float32Array(F); let mx = 0;
  for(let f = 0; f < F; f++){ let s = 0; for(let i = f * fr; i < (f + 1) * fr; i++){ const v = isF ? pcm[i] : pcm[i] / 32768; s += v * v; } rms[f] = Math.sqrt(s / fr); if(rms[f] > mx) mx = rms[f]; }
  const th = Math.max(0.004, mx * 0.045), runs = [];
  for(let f = 0; f < F;){ if(rms[f] < th){ let g = f; while(g < F && rms[g] < th) g++; if(g - f >= 12) runs.push({c:(f + g) / 2 / 100, len:(g - f) / 100}); f = g; } else f++; }
  return runs;
}
async function align(o){   // o: {key, models:[...], pcm, sr, texts:[...]} → segs 또는 null
  const N = o.texts.length; if(N < 2) return null;
  const prompt = `이 녹음은 한국어 선생님이 아래 ${N}개 문단을 번호 순서대로 읽은 것이에요 (영어·중국어 문장도 있어요).\n각 문단이 녹음에서 시작하는 시각(초, 소수점 한 자리)을 순서대로 담은 JSON 숫자 배열 하나만 답하세요. 배열 길이는 정확히 ${N}개여야 해요.\n\n` + o.texts.map((t, i) => `${i + 1}. ${t}`).join("\n");
  const body = JSON.stringify({contents:[{role:"user", parts:[{inlineData:{mimeType:"audio/wav", data:wav8k(o.pcm, o.sr)}}, {text:prompt}]}], generationConfig:{responseMimeType:"application/json", temperature:0}});
  let starts = null;
  for(const m of o.models.slice(0, 3)){
    try{
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(m) + ":generateContent", {method:"POST", headers:{"content-type":"application/json", "x-goog-api-key":o.key}, body});
      if(!r.ok) continue;
      const d = await r.json(), tx = ((((d.candidates || [])[0] || {}).content || {}).parts || []).filter(p => p.text && !p.thought).map(p => p.text).join("");
      const a = JSON.parse(tx.slice(tx.indexOf("["), tx.lastIndexOf("]") + 1)).map(Number);
      if(a.length === N && a.every((x, i) => isFinite(x) && (!i || x >= a[i - 1]))){ starts = a; break; }
    }catch(e){}
  }
  if(!starts) return null;
  const runs = silences(o.pcm, o.sr), dur = o.pcm.length / o.sr, cuts = [];
  let prev = 0;
  for(let i = 1; i < N; i++){
    const t = starts[i];   // 문단은 쉼이 끝난 직후 시작 → 쉼 가운데는 t 조금 앞
    const cand = runs.filter(r => r.c > prev + 0.3 && r.c > t - 2.2 && r.c < t + 0.8).sort((x, y) => (y.len * 2 - Math.abs(y.c - (t - 0.3))) - (x.len * 2 - Math.abs(x.c - (t - 0.3))))[0];
    const at = Math.min(dur, Math.max(prev + 0.3, cand ? cand.c : t - 0.15)); cuts.push(at); prev = at;
  }
  const pts = [0].concat(cuts.map(x => Math.round(x * o.sr)), [o.pcm.length]);
  return o.texts.map((_, i) => [pts[i], pts[i + 1]]);
}
function repack(buf, head){   // 소리(ADPCM)는 그대로, 머리말(자르는 위치)만 바꿈
  const u = new Uint8Array(buf), hl = new DataView(u.buffer, u.byteOffset).getUint32(0, true), a = u.subarray(4 + hl);
  const h = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(4 + h.length + a.length);
  new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4); out.set(a, 4 + h.length); return out;
}

/* ---- 3) IMA ADPCM ---- */
const STEP = [7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
const IDX = [-1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8];
function encode(pcm){
  const out = new Uint8Array(Math.ceil(pcm.length / 2)); let pred = 0, idx = 0;
  for(let i = 0; i < pcm.length; i++){
    const step = STEP[idx]; let diff = pcm[i] - pred, nib = 0; if(diff < 0){ nib = 8; diff = -diff; }
    let dq = step >> 3; if(diff >= step){ nib |= 4; diff -= step; dq += step; } if(diff >= step >> 1){ nib |= 2; diff -= step >> 1; dq += step >> 1; } if(diff >= step >> 2){ nib |= 1; dq += step >> 2; }
    pred += (nib & 8) ? -dq : dq; if(pred > 32767) pred = 32767; else if(pred < -32768) pred = -32768;
    idx += IDX[nib]; if(idx < 0) idx = 0; else if(idx > 88) idx = 88;
    if(i & 1) out[i >> 1] |= nib << 4; else out[i >> 1] = nib;
  }
  return out;
}
function decode(bytes, n){
  const out = new Float32Array(n); let pred = 0, idx = 0;
  for(let i = 0; i < n; i++){
    const nib = (i & 1) ? bytes[i >> 1] >> 4 : bytes[i >> 1] & 15, step = STEP[idx];
    let dq = step >> 3; if(nib & 4) dq += step; if(nib & 2) dq += step >> 1; if(nib & 1) dq += step >> 2;
    pred += (nib & 8) ? -dq : dq; if(pred > 32767) pred = 32767; else if(pred < -32768) pred = -32768;
    idx += IDX[nib]; if(idx < 0) idx = 0; else if(idx > 88) idx = 88;
    out[i] = pred / 32768;
  }
  return out;
}
function pack(head, pcm){
  const h = new TextEncoder().encode(JSON.stringify(Object.assign({n: pcm.length}, head))), a = encode(pcm), out = new Uint8Array(4 + h.length + a.length);
  new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4); out.set(a, 4 + h.length); return out;
}
function unpack(buf){
  const u = new Uint8Array(buf), hl = new DataView(u.buffer, u.byteOffset).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl)));
  return {head, pcm: decode(u.subarray(4 + hl), head.n)};
}

/* ---- 4) 재생 ---- */
let ctx = null, an = null, src = null, lvBuf = null, pend = null;
function audio(){
  if(!ctx){ const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); an = ctx.createAnalyser(); an.fftSize = 512; an.connect(ctx.destination); lvBuf = new Float32Array(an.fftSize); }
  if(ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}
function level(){ if(!an || !src) return 0; an.getFloatTimeDomainData(lvBuf); let s = 0; for(let i = 0; i < lvBuf.length; i++) s += lvBuf[i] * lvBuf[i]; return Math.min(1, Math.max(0, (Math.sqrt(s / lvBuf.length) - 0.005) * 9)); }
function stop(){ if(src){ try{ src.onended = null; src.stop(); }catch(e){} src = null; } if(pend){ const r = pend; pend = null; r(); } }
/* 안드로이드는 멈춤·화면 꺼짐·앱 전환·마이크 사용 뒤 소리 엔진을 재워 둠 → 깨우고, 안 깨면 화면을 한 번 누를 때까지 기다림.
   어떤 경우에도 문장 길이 + 여유 시간이 지나면 끝난 것으로 보고 넘어감(멈춰 서지 않게) */
let onBlocked = null;
/* 목소리 크기 맞추기: 엔진(구글 TTS·Live·보조)마다 크기가 달라 갑자기 커지지 않게, 말소리 구간의 평균 크기를 같은 목표로 */
const LOUD_TARGET = 0.085;
function loudGain(f32, sr){
  const fr = Math.max(1, Math.round((sr || 24000) * 0.02)); let sum = 0, n = 0;
  for(let i = 0; i + fr <= f32.length; i += fr){ let s = 0; for(let j = i; j < i + fr; j++) s += f32[j] * f32[j]; const r = Math.sqrt(s / fr); if(r > 0.012){ sum += r; n++; } }
  if(!n) return 1; return Math.min(3, Math.max(0.25, LOUD_TARGET / (sum / n)));
}
function leveled(f32, sr){
  if(f32.__lv) return f32.__lv;
  const g = loudGain(f32, sr); let out = f32;
  if(Math.abs(g - 1) > 0.06){ out = new Float32Array(f32.length); for(let i = 0; i < f32.length; i++){ let v = f32[i] * g; if(v > 0.9) v = 0.9 + (v - 0.9) * 0.2; else if(v < -0.9) v = -0.9 + (v + 0.9) * 0.2; out[i] = Math.max(-0.99, Math.min(0.99, v)); } }
  try{ f32.__lv = out; }catch(e){} return out;
}
function play(f32, sr, rate){
  f32 = leveled(f32, sr);
  const c = audio(); stop();
  return new Promise(res => {
    let done = false; const fin = () => { if(done) return; done = true; if(pend === fin) pend = null; res(); };
    pend = fin;
    const go = () => {
      if(done) return;
      const b = c.createBuffer(1, Math.max(1, f32.length), sr); b.copyToChannel(f32, 0);
      const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; s.connect(an);
      s.onended = () => { if(src === s) src = null; fin(); }; src = s; s.start();
      setTimeout(() => { if(!done){ if(src === s){ try{ s.onended = null; s.stop(); }catch(e){} src = null; } fin(); } }, f32.length / sr / (rate || 1) * 1000 + 2000);
    };
    if(c.state === "running"){ go(); return; }
    Promise.race([c.resume().catch(() => {}), new Promise(r => setTimeout(r, 700))]).then(() => {
      if(done) return;
      if(c.state === "running"){ go(); return; }
      if(onBlocked) onBlocked(true);
      const h = () => { document.removeEventListener("pointerdown", h, true); c.resume().catch(() => {}).then(() => { if(onBlocked) onBlocked(false); go(); }); };
      document.addEventListener("pointerdown", h, true);
    });
  });
}
window.GeminiTTS = {LOUD_TARGET, leveled, synth, align, repack, allExhausted, exhausted, split, weight, pack, unpack, play, stop, level, unlock: audio, bytesToB64, MODELS, set onBlocked(f){ onBlocked = f; }};
})();
