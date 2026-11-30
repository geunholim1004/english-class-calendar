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
let goodModel = null;
async function synth(o){   // o: {key, text, voice, style}
  const models = goodModel ? [goodModel].concat(MODELS.filter(m => m !== goodModel)) : MODELS;
  let last = "";
  for(const m of models){
    const bodies = [
      {contents:[{role:"user", parts:[{text:o.text, speech_metadata:{style:o.style}}]}], generationConfig:{responseModalities:["AUDIO"], speechConfig:{voiceConfig:{voice:o.voice}}}},
      {contents:[{role:"user", parts:[{text:o.style + "\n\n" + o.text}]}], generationConfig:{responseModalities:["AUDIO"], speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:o.voice}}}}}
    ];
    for(const body of bodies){
      let r, d;
      try{ r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent", {method:"POST", headers:{"content-type":"application/json", "x-goog-api-key":o.key}, body:JSON.stringify(body)}); d = await r.json().catch(() => ({})); }
      catch(e){ last = "연결 실패"; continue; }
      if(r.status === 429){ const e = new Error("오늘 구글 목소리 무료 사용량을 다 썼어요"); e.code = "quota"; throw e; }
      if(r.status === 401 || r.status === 403){ const e = new Error("Gemini 키를 확인해 주세요"); e.code = "key"; throw e; }
      if(!r.ok){ last = (d.error && d.error.message) || ("오류 " + r.status); if(r.status === 404) break; continue; }
      const p = ((((d.candidates || [])[0] || {}).content || {}).parts || []).find(x => x.inlineData && x.inlineData.data);
      if(!p){ last = "소리가 비어 있어요"; continue; }
      goodModel = m;
      const a = pcmFromAudio(b64ToBytes(p.inlineData.data), p.inlineData.mimeType);
      return {pcm: a.pcm, sr: a.sr, model: m};
    }
  }
  throw new Error(last || "목소리를 만들지 못했어요");
}

/* ---- 2) 쉼(무음)으로 문단 나누기 ---- */
function split(pcm, sr, weights){
  const N = weights.length; if(N <= 1) return [[0, pcm.length]];
  const fr = Math.round(sr * 0.01), F = Math.floor(pcm.length / fr), rms = new Float32Array(F);
  let mx = 0; for(let f = 0; f < F; f++){ let s = 0; for(let i = f * fr; i < (f + 1) * fr; i++){ const v = pcm[i] / 32768; s += v * v; } rms[f] = Math.sqrt(s / fr); if(rms[f] > mx) mx = rms[f]; }
  const th = Math.max(0.004, mx * 0.045), runs = [];
  for(let f = 0; f < F;){ if(rms[f] < th){ let g = f; while(g < F && rms[g] < th) g++; if(g - f >= 18 && f > 0 && g < F) runs.push({a:f, b:g, len:g - f}); f = g; } else f++; }
  const tot = weights.reduce((a, b) => a + b, 0), cum = []; let c = 0; for(let i = 0; i < N - 1; i++){ c += weights[i]; cum.push(c / tot * F); }
  let cuts = null;
  if(runs.length >= N - 1){   // 1) 가장 긴 쉼 N-1개
    const pick = runs.slice().sort((x, y) => y.len - x.len).slice(0, N - 1).sort((x, y) => x.a - y.a).map(r => (r.a + r.b) / 2);
    const ok = pick.every((p, i) => { const prev = i ? pick[i - 1] : 0, eprev = i ? cum[i - 1] : 0, d = p - prev, ed = cum[i] - eprev; return d > 20 && d / ed > 0.33 && d / ed < 3; });
    if(ok) cuts = pick;
  }
  if(!cuts){   // 2) 글자 수 비율 자리 근처의 쉼에 맞춤
    cuts = []; let prev = 0;
    for(let i = 0; i < N - 1; i++){ const t = cum[i], win = Math.max(60, (t - prev) * 0.35);
      const near = runs.filter(r => (r.a + r.b) / 2 > prev + 20 && Math.abs((r.a + r.b) / 2 - t) < win).sort((x, y) => (y.len - Math.abs((y.a + y.b) / 2 - t) / 8) - (x.len - Math.abs((x.a + x.b) / 2 - t) / 8))[0];
      const at = near ? (near.a + near.b) / 2 : t; cuts.push(at); prev = at; }
  }
  const pts = [0].concat(cuts.map(x => Math.round(x) * fr), [pcm.length]);
  return weights.map((_, i) => [pts[i], pts[i + 1]]);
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
function play(f32, sr, rate){
  const c = audio(); stop();
  return new Promise(res => {
    const b = c.createBuffer(1, Math.max(1, f32.length), sr); b.copyToChannel(f32, 0);
    const s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate || 1; s.connect(an);
    s.onended = () => { if(src === s) src = null; if(pend === res) pend = null; res(); }; src = s; pend = res; s.start();
  });
}
window.GeminiTTS = {synth, split, pack, unpack, play, stop, level, unlock: audio, bytesToB64, MODELS};
})();
