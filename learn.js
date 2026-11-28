"use strict";
/* =====================================================================
   📒 학습 노트 (학생별) — 반복 실수 · 말하기 습관 · 레벨 · 연습 주제를 모아 AI 코치가 다음 연습에 반영
   개인정보 보호
   - 저장: english-class-share/learn/<아이디 해시>.json  (파일 이름에 아이디가 드러나지 않음)
   - 내용은 학생마다 다른 열쇠(K, 무작위 256비트)로 AES-GCM 암호화
       boxU = 학생 비밀번호로 잠근 K  → 학생 본인만 (로그인할 때 이 기기에 K 를 꺼내 둠)
       boxM = 마스터 공개키(RSA)로 잠근 K → 허브 마스터만 (전체 학습 노트 보기·md 내려받기)
     다른 선생님·학생 계정은 같은 저장소를 읽어도 내용을 못 봄
   - 문장은 이메일·전화·주소 링크·긴 숫자를 지우고 100자까지만 저장
   달력(app.js) · 음성 코치 · 글쓰기 코치 · 허브가 함께 씀 (전역 LN)
   ===================================================================== */
(function(){
const SHARE = "english-class-share", ACCESS = "english-class-access", BRANCH = "main", AUTHKEY = "eng-class-gh-auth";
const KEYP = "eng-learn-key:";
const te = s => new TextEncoder().encode(s), td = b => new TextDecoder().decode(b);
const b64e = u => { u = new Uint8Array(u); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const b64d = s => Uint8Array.from(atob(String(s).replace(/\s/g, "")), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n));
const auth = () => { try { return JSON.parse(localStorage.getItem(AUTHKEY) || "null"); } catch(e) { return null; } };
const me = () => String((auth() || {}).login || "").toLowerCase();
async function sha16(s){ return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", te(s)))).map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 24); }
const path = async id => "learn/" + await sha16("ecc-learn:" + String(id).toLowerCase()) + ".json";
async function pbk(pw, salt){ const b = await crypto.subtle.importKey("raw", te(pw), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:200000, hash:"SHA-256"}, b, {name:"AES-GCM", length:256}, false, ["encrypt","decrypt"]); }
const aes = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt","decrypt"]);
async function enc(key, bytes){ const iv = rnd(12); return {iv: b64e(iv), ct: b64e(await crypto.subtle.encrypt({name:"AES-GCM", iv}, key, bytes))}; }
async function dec(key, box){ return new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM", iv: b64d(box.iv)}, key, b64d(box.ct))); }
function hdr(tok){ return {Accept:"application/vnd.github+json", Authorization:"Bearer " + tok}; }
async function getFile(repo, p, a){ a = a || auth(); const r = await fetch(`https://api.github.com/repos/${a.owner}/${repo}/contents/${p}?ref=${BRANCH}&t=${Date.now()}`, {headers: hdr(a.token), cache:"no-store"});
  if (r.status === 404) return {data:null, sha:null}; if (!r.ok) throw new Error("HTTP " + r.status); const j = await r.json(); return {data: JSON.parse(td(b64d(j.content))), sha: j.sha}; }
async function putFile(repo, p, obj, msg, sha, a){ a = a || auth(); const body = {message: msg, content: b64e(te(JSON.stringify(obj))), branch: BRANCH}; if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${a.owner}/${repo}/contents/${p}`, {method:"PUT", headers: Object.assign({"Content-Type":"application/json"}, hdr(a.token)), body: JSON.stringify(body)});
  if (r.status === 409 || r.status === 422){ const e = new Error("conflict"); e.conflict = true; throw e; } if (!r.ok) throw new Error("HTTP " + r.status); return (await r.json()).content.sha; }
async function masterPub(a){ const g = await getFile(ACCESS, "hub/master-pub.json", a); if (!g.data || !g.data.spki) return null; return crypto.subtle.importKey("spki", b64d(g.data.spki), {name:"RSA-OAEP", hash:"SHA-256"}, false, ["encrypt"]); }

const blank = () => ({v:1, mistakes:[], habits:{answers:0, words:0, short:0, korean:0, sessions:0}, levels:[], topics:{}, updatedAt:""});
const redact = s => String(s || "").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/https?:\/\/\S+/g, "[link]").replace(/\+?\d[\d\s-]{7,}\d/g, "[number]").replace(/\s+/g, " ").trim().slice(0, 100);
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ").trim();

let cache = null, sha = null, timer = null, saving = null;
function keyB64(id){ try { return localStorage.getItem(KEYP + (id || me())) || ""; } catch(e) { return ""; } }
const LN = {
  redact,
  hasKey: id => !!keyB64(id),
  // 로그인할 때 (비밀번호를 아는 순간) 부름: 노트 열쇠를 꺼내 이 기기에 둠. 처음이면 노트를 새로 만듦
  async unlockWithPw(id, pw, a){
    a = a || auth(); id = String(id).toLowerCase(); if (!a || !a.token || !pw) return false;
    const p = await path(id), g = await getFile(SHARE, p, a);
    if (g.data && g.data.boxU){
      try { const salt = b64d(g.data.salt), K = await dec(await pbk(pw, salt), g.data.boxU); localStorage.setItem(KEYP + id, b64e(K)); return true; }
      catch(e) {   // 비밀번호가 바뀜(초기화) → 마스터 사본으로만 열 수 있음. 새 비밀번호로 새 노트 시작, 예전 것은 old 로 보관
        const K = rnd(32), salt = rnd(16), pub = await masterPub(a).catch(() => null);
        const obj = {v:1, salt: b64e(salt), boxU: await enc(await pbk(pw, salt), K), boxM: pub ? b64e(await crypto.subtle.encrypt({name:"RSA-OAEP"}, pub, K)) : null, data: await enc(await aes(K), te(JSON.stringify(blank()))), old: g.data.old ? [g.data].concat(g.data.old).slice(0, 3) : [{boxM: g.data.boxM, data: g.data.data}]};
        await putFile(SHARE, p, obj, "Learning notes: new key", g.sha, a); localStorage.setItem(KEYP + id, b64e(K)); return true; }
    }
    const K = rnd(32), salt = rnd(16), pub = await masterPub(a).catch(() => null);
    const obj = {v:1, salt: b64e(salt), boxU: await enc(await pbk(pw, salt), K), boxM: pub ? b64e(await crypto.subtle.encrypt({name:"RSA-OAEP"}, pub, K)) : null, data: await enc(await aes(K), te(JSON.stringify(blank())))};
    try { await putFile(SHARE, p, obj, "Learning notes: create", g.sha, a); } catch(e) { if (!e.conflict) throw e; return LN.unlockWithPw(id, pw, a); }
    localStorage.setItem(KEYP + id, b64e(K)); return true;
  },
  // 이미 로그인해 있던 기기: 비밀번호가 맞는지 먼저 확인 (틀린 비밀번호로 새 노트가 생기지 않게)
  async verifyUserPw(id, pw){
    const a = auth(); const g = await getFile(ACCESS, "users.json", a); const u = ((g.data && g.data.users) || []).find(x => x.id === String(id).toLowerCase()); if (!u || !u.box) return false;
    try { await dec(await (async () => { const b = await crypto.subtle.importKey("raw", te(pw), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({name:"PBKDF2", salt: b64d(u.box.salt), iterations: u.box.iter || 250000, hash:"SHA-256"}, b, {name:"AES-GCM", length:256}, false, ["decrypt"]); })(), u.box); return true; } catch(e) { return false; }
  },
  async load(){
    const id = me(), kb = keyB64(id); if (!kb) return null;
    const g = await getFile(SHARE, await path(id)); sha = g.sha;
    if (!g.data || !g.data.data){ cache = blank(); return cache; }
    try { cache = Object.assign(blank(), JSON.parse(td(await dec(await aes(b64d(kb)), g.data.data)))); } catch(e) { cache = null; try { localStorage.removeItem(KEYP + id); } catch(_) {} return null; }
    return cache;
  },
  notes: () => cache,
  changed(){ if (!cache) return; cache.updatedAt = new Date().toISOString(); clearTimeout(timer); timer = setTimeout(() => LN.save(), 3000); },
  async save(){
    if (!cache || !keyB64()) return; if (saving) return saving;
    saving = (async () => { const id = me(), p = await path(id), K = await aes(b64d(keyB64(id)));
      for (let i = 0; i < 2; i++){
        const g = await getFile(SHARE, p); if (!g.data) return;
        if (i){ try { const remote = JSON.parse(td(await dec(K, g.data.data))); cache = merge(remote, cache); } catch(e) {} }
        const obj = Object.assign({}, g.data, {data: await enc(K, te(JSON.stringify(cache)))});
        try { sha = await putFile(SHARE, p, obj, "Learning notes: update", g.sha); return; } catch(e) { if (!e.conflict) throw e; } } })().finally(() => { saving = null; });
    return saving;
  },
  // 문장 전체가 아니라 "바뀐 부분 + 앞뒤 한 단어"만 실수 패턴으로 묶음 (예: "i am agree" → "i agree")
  pattern(wrong, right){
    const A = norm(wrong).split(" "), B = norm(right).split(" "); let i = 0; while (i < A.length && i < B.length && A[i] === B[i]) i++;
    let j = 0; while (j < A.length - i && j < B.length - i && A[A.length - 1 - j] === B[B.length - 1 - j]) j++;
    if (i === A.length && i === B.length) return null;
    const s0 = Math.max(0, i - 1), wa = A.slice(s0, Math.min(A.length, A.length - j + 1)), wb = B.slice(s0, Math.min(B.length, B.length - j + 1));
    if (wa.length > 8 || wb.length > 10) return {w: redact(wrong), r: redact(right)};
    return {w: wa.join(" "), r: wb.join(" ")};
  },
  addCorrection(wrong, right, why, src){
    if (!cache || !wrong || !right || norm(wrong) === norm(right)) return;
    const pt = LN.pattern(wrong, right); if (!pt) return;
    const k = norm(pt.w) + "→" + norm(pt.r); let m = cache.mistakes.find(x => (norm(x.w) + "→" + norm(x.r)) === k);
    if (!m){ m = {w: pt.w, r: pt.r, why: redact(why), n: 0, src: src || "", first: today()}; cache.mistakes.push(m); }
    m.n++; m.last = today(); m.ex = redact(wrong); if (why) m.why = redact(why);
    cache.mistakes.sort((a, b) => b.n - a.n || String(b.last).localeCompare(String(a.last))); cache.mistakes = cache.mistakes.slice(0, 120); LN.changed();
  },
  addAnswer(text){
    if (!cache) return; const w = String(text || "").trim().split(/\s+/).filter(Boolean).length; if (!w) return;
    const h = cache.habits; h.answers++; h.words += w; if (w < 8) h.short++; if (/[가-힣]/.test(text)) h.korean++; LN.changed();
  },
  addSession(){ if (cache){ cache.habits.sessions++; LN.changed(); } },
  addTopic(k){ if (cache && k){ cache.topics[k] = (cache.topics[k] || 0) + 1; LN.changed(); } },
  addLevel(lv, avg){ if (cache && lv){ cache.levels.push({lv, avg, at: today()}); cache.levels = cache.levels.slice(-10); LN.changed(); } },
  // AI 코치에게 넘길 요약 (개인정보 없음)
  promptText(n){
    n = n || cache; if (!n) return "";
    const h = n.habits, avg = h.answers ? Math.round(h.words / h.answers) : 0, top = n.mistakes.slice(0, 8);
    const parts = [];
    if (top.length) parts.push("Recurring mistakes from earlier sessions (most frequent first): " + top.map(m => `"${m.w}" → "${m.r}" (${m.n}×${m.ex ? `, e.g. "${m.ex}"` : ""})`).join("; ") + ".");
    if (h.answers >= 5){ const hb = [`average answer length ${avg} words`]; if (h.short / h.answers > 0.4) hb.push("often gives very short answers — encourage longer answers with a reason and an example"); if (h.korean / h.answers > 0.2) hb.push("often switches to Korean — gently encourage staying in English"); parts.push("Speaking habits: " + hb.join("; ") + "."); }
    if (n.levels.length) parts.push(`Latest estimated level: ${n.levels[n.levels.length - 1].lv}.`);
    if (!parts.length) return "";
    return "\nLEARNER NOTES (private, use them to personalise this session; never read them out): " + parts.join(" ") + " When the learner repeats one of these mistakes, point it out briefly and ask them to say it again correctly. Occasionally create a chance to use the correct forms.";
  },
  toMd(n, id, name){
    n = n || cache || blank(); const h = n.habits, avg = h.answers ? Math.round(h.words / h.answers) : 0;
    return [`# 학습 노트 · ${name || id}`, "", `업데이트: ${n.updatedAt || "-"}`, "",
      "## 반복하는 실수", n.mistakes.length ? "| 틀린 표현 | 바른 표현 | 예문 | 설명 | 횟수 | 마지막 |\n|---|---|---|---|---|---|\n" + n.mistakes.slice(0, 40).map(m => `| ${m.w} | ${m.r} | ${(m.ex || "").replace(/\|/g, "/")} | ${(m.why || "").replace(/\|/g, "/")} | ${m.n} | ${m.last || ""} |`).join("\n") : "아직 없어요.", "",
      "## 말하기 습관", `- 답한 횟수: ${h.answers} · 평균 ${avg}단어`, `- 짧은 답(8단어 미만): ${h.short}회`, `- 한국어 섞음: ${h.korean}회`, `- 연습 세션: ${h.sessions}회`, "",
      "## 레벨", n.levels.length ? n.levels.map(l => `- ${l.at}: ${l.lv}${l.avg ? ` (평균 ${l.avg}단어)` : ""}`).join("\n") : "- 아직 없음", "",
      "## 연습한 주제", Object.keys(n.topics).length ? Object.entries(n.topics).sort((a, b) => b[1] - a[1]).map(([k, v]) => `- ${k}: ${v}회`).join("\n") : "- 아직 없음", ""].join("\n");
  },
  // 허브 마스터: 마스터 개인키로 모든 학생 노트 열기
  async readAllAsMaster(ids, priv, a){
    const out = [];
    for (const id of ids){ try { const g = await getFile(SHARE, await path(id), a); if (!g.data || !g.data.boxM) continue;
        const K = new Uint8Array(await crypto.subtle.decrypt({name:"RSA-OAEP"}, priv, b64d(g.data.boxM)));
        out.push({id, notes: Object.assign(blank(), JSON.parse(td(await dec(await aes(K), g.data.data))))}); } catch(e) {} }
    return out;
  },
  zip(files){   // [{name, text}] → Blob (압축 없는 zip)
    const crcT = (() => { const t = []; for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    const crc = u => { let c = 0xFFFFFFFF; for (const b of u) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const parts = [], central = []; let off = 0;
    const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    for (const f of files){ const nm = te(f.name), data = te(f.text), c = crc(data);
      const loc = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0)]);
      parts.push(loc, nm, data);
      central.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
      off += loc.length + nm.length + data.length; }
    const cs = central.reduce((s, x) => s + x.length, 0);
    return new Blob([...parts, ...central, new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)])], {type:"application/zip"});
  },
  download(name, blobOrText, type){ const b = blobOrText instanceof Blob ? blobOrText : new Blob([blobOrText], {type: type || "text/markdown"}); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
};
function today(){ return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
function merge(a, b){   // 다른 기기에서 먼저 저장했을 때 합치기 (횟수는 큰 쪽)
  const o = Object.assign(blank(), b); const map = new Map(); [...(a.mistakes || []), ...(b.mistakes || [])].forEach(m => { const k = norm(m.w), x = map.get(k); map.set(k, x ? Object.assign({}, x, m, {n: Math.max(x.n, m.n)}) : m); });
  o.mistakes = [...map.values()].sort((x, y) => y.n - x.n); ["answers","words","short","korean","sessions"].forEach(k => o.habits[k] = Math.max((a.habits || {})[k] || 0, (b.habits || {})[k] || 0));
  o.topics = Object.assign({}, a.topics || {}, b.topics || {}); o.levels = (b.levels || []).length >= (a.levels || []).length ? b.levels : a.levels; return o;
}
window.LN = LN;
})();
