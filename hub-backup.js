"use strict";
/* =====================================================================
   허브 마스터 · 💾 전체 데이터 백업 / 복구
   - 백업: 마스터 토큰으로 english-class-private · english-class-share · english-class-access 의 모든 파일을
          하나의 JSON 파일(english-class-backup-날짜.json)로 내려받음 → 구글 드라이브 백업 폴더에 올려 두기
   - 복구: 그 JSON 을 골라 저장소에 다시 써 넣음 (새 저장소·새 계정으로 옮길 때도 사용)
   코드(english-class-calendar)는 구글 드라이브의 git bundle / zip 으로 따로 보관 (RECOVERY.md 참고)
   ===================================================================== */
const BK_REPOS = () => [priv(), SHARE, ACCESS];
const ghH = () => ({Accept:"application/vnd.github+json", Authorization:"Bearer " + auth.token});
async function ghJ(url, opt){ const r = await fetch("https://api.github.com" + url, Object.assign({headers: ghH(), cache:"no-store"}, opt || {})); if (!r.ok) throw new Error(url.split("?")[0] + " HTTP " + r.status); return r.json(); }
function bkMsg(t, bad){ const el = $("bkMsg"); if (el){ el.className = "hint" + (bad ? " bad" : ""); el.textContent = t; } }
async function doBackup(){
  const out = {v: 1, kind: "english-class-backup", at: new Date().toISOString(), owner: owner(), repos: {}};
  let n = 0, bytes = 0;
  for (const repo of BK_REPOS()){
    bkMsg(`${repo} 읽는 중…`);
    let tree; try { tree = await ghJ(`/repos/${owner()}/${repo}/git/trees/${BRANCH}?recursive=1`); } catch(e) { out.repos[repo] = {error: e.message, files: []}; continue; }
    const files = [];
    for (const it of tree.tree.filter(x => x.type === "blob")){
      const b = await ghJ(`/repos/${owner()}/${repo}/git/blobs/${it.sha}`);
      files.push({path: it.path, b64: String(b.content || "").replace(/\n/g, "")}); n++; bytes += it.size || 0;
      if (n % 10 === 0) bkMsg(`${repo} · 파일 ${n}개 읽음…`);
    }
    out.repos[repo] = {files, truncated: !!tree.truncated};
  }
  const p = kst(), name = `english-class-backup-${p.year}${p.month}${p.day}-${p.hour}${p.minute}.json`;
  const blob = new Blob([JSON.stringify(out)], {type: "application/json"}), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  D.settings.lastBackup = nowStamp(); save([], "backup taken");
  const miss = Object.entries(out.repos).filter(([, v]) => v.error).map(([k]) => k);
  bkMsg(`✓ ${name} 내려받았어요 · 파일 ${n}개 · ${(bytes / 1024).toFixed(0)}KB${miss.length ? " · 못 읽은 저장소: " + miss.join(", ") : ""}. 구글 드라이브 백업 폴더에 올려 두세요.`, !!miss.length);
}
async function putFile(repo, path, b64, sha){
  const body = {message: `Restore ${path} from backup`, content: b64, branch: BRANCH}; if (sha) body.sha = sha;
  const r = await fetch(`https://api.github.com/repos/${owner()}/${repo}/contents/${path.split("/").map(encodeURIComponent).join("/")}`, {method:"PUT", headers: Object.assign({"Content-Type":"application/json"}, ghH()), body: JSON.stringify(body)});
  if (!r.ok) throw new Error(`${repo}/${path} HTTP ${r.status}`);
}
async function doRestore(file, mode){
  let bk; try { bk = JSON.parse(await file.text()); } catch(e) { return bkMsg("백업 파일을 읽을 수 없어요.", true); }
  if (!bk || bk.kind !== "english-class-backup" || !bk.repos) return bkMsg("영어 수업 백업 파일이 아니에요.", true);
  const map = {[Object.keys(bk.repos).find(k => k.includes("private")) || "english-class-private"]: priv(), [SHARE]: SHARE, [ACCESS]: ACCESS};
  let n = 0, skip = 0, fail = [];
  for (const [src, v] of Object.entries(bk.repos)){
    const repo = map[src] || src; if (!v.files) continue;
    let cur = {}; try { const t = await ghJ(`/repos/${owner()}/${repo}/git/trees/${BRANCH}?recursive=1`); t.tree.forEach(x => { if (x.type === "blob") cur[x.path] = x.sha; }); } catch(e) {}
    for (const f of v.files){
      if (mode === "missing" && cur[f.path]){ skip++; continue; }
      try { await putFile(repo, f.path, f.b64, cur[f.path]); n++; } catch(e) { fail.push(e.message); }
      if ((n + skip) % 5 === 0) bkMsg(`${repo} 복구 중… ${n}개 씀`);
    }
  }
  bkMsg(`✓ 복구 끝 · ${n}개 씀${skip ? ` · ${skip}개는 이미 있어서 건너뜀` : ""}${fail.length ? ` · 실패 ${fail.length}개 (${fail.slice(0, 2).join(", ")})` : ""}. 새로고침해서 확인하세요.`, !!fail.length);
}
function backupCard(){
  const last = (D && D.settings && D.settings.lastBackup) || "";
  const days = last ? Math.floor((Date.now() - (Date.parse(last.replace(" ", "T") + ":00+09:00") || 0)) / 86400e3) : null;
  return `<div class="card" id="bkCard"><h2>💾 백업 · 복구 ${days === null || days > 7 ? `<span class="tag warn">${days === null ? "아직 백업 안 함" : days + "일 전 백업"}</span>` : `<span class="tag">마지막 백업 ${esc(last)}</span>`}</h2>
    <p class="hint">GitHub에 문제가 생겨도 되살릴 수 있게, 데이터 저장소 3곳(${BK_REPOS().join(" · ")})의 모든 파일을 파일 하나로 내려받아요. 내려받은 파일을 <b>구글 드라이브 › 영어수업 시스템 백업</b> 폴더에 올려 두세요. (일주일에 한 번 추천)</p>
    <div class="btns"><button class="sm" data-act="bkDo">💾 지금 전체 백업 내려받기</button>
      <label class="btn ghost sm" style="cursor:pointer">♻ 백업 파일로 복구…<input type="file" id="bkFile" accept=".json,application/json" hidden></label></div>
    <div class="hint" id="bkMsg"></div></div>`;
}
Object.assign(ACT, {
  bkDo: async (d, b) => { b.disabled = true; try { await doBackup(); } catch(e) { bkMsg("백업 실패: " + e.message, true); } b.disabled = false; },
  bkGo: async () => { const f = window.__bkFile, mode = $("bkMode") && $("bkMode").value; if (!f || ($("bkW").value.trim() !== "복구")) return; closeSheet();
    try { await doRestore(f, mode); } catch(e) { bkMsg("복구 실패: " + e.message, true); } },
});
document.addEventListener("change", e => { if (e.target.id !== "bkFile" || !e.target.files[0]) return; window.__bkFile = e.target.files[0]; e.target.value = "";
  openSheet(`<h2>♻ 백업으로 복구할까요?</h2><p style="font-size:14px">파일: <b>${esc(window.__bkFile.name)}</b><br>저장소에 백업 내용을 다시 써 넣어요. <b>되돌릴 수 없으니</b> 먼저 지금 상태를 백업해 두는 게 안전해요.</p>
    <label>방식</label><select id="bkMode"><option value="missing">없어진 파일만 되살리기 (추천)</option><option value="all">모든 파일을 백업 내용으로 덮어쓰기</option></select>
    <label>확인하려면 <b>복구</b> 라고 입력하세요</label><input id="bkW" autocomplete="off">
    <div class="btns"><button class="ghost" data-act="close">취소</button><button class="danger" data-act="bkGo" style="flex:1">복구 시작</button></div>`); });

/* ---------- 📚 학생 학습 노트 (마스터만 열 수 있음 · learn.js) ---------- */
let LNALL = null;
function notesCard(){
  return `<div class="card" id="lnCard"><h2>📚 학생 학습 노트</h2>
    <p class="hint">AI 코치가 학생마다 모은 반복 실수·말하기 습관·레벨이에요. 학생 비밀번호와 마스터 키로만 열리게 암호화돼 있어요.</p>
    ${LNALL ? (LNALL.length ? LNALL.map(x => { const n = x.notes, h = n.habits, avg = h.answers ? Math.round(h.words / h.answers) : 0, lv = n.levels[n.levels.length - 1];
        return `<div class="item"><div class="hd"><b>${esc(x.id)}</b><span>${lv ? `<span class="tag violet">${esc(lv.lv)}</span>` : ""}<span class="tag gray">답 ${h.answers} · 평균 ${avg}단어</span></span></div>
          <div class="meta">${n.mistakes.slice(0, 3).map(m => `${esc(m.w)} → <b>${esc(m.r)}</b> (${m.n}×)`).join(" · ") || "아직 모인 실수 없음"}</div></div>`; }).join("") : `<div class="empty">아직 학습 노트가 없어요. 학생이 로그인해서 코치를 쓰면 생겨요.</div>`) : ""}
    <div class="btns"><button class="sm ghost" data-act="lnLoad">📖 노트 열어 보기</button>${LNALL && LNALL.length ? `<button class="sm" data-act="lnZip">📦 모두 md로 내려받기 (zip)</button>` : ""}</div><div class="hint" id="lnMsg"></div></div>`;
}
Object.assign(ACT, {
  lnLoad: async () => { const m = $("lnMsg"); m.textContent = "여는 중…";
    try { const g = await ghGet(ACCESS, "users.json"); const ids = ((g.data && g.data.users) || []).map(u => u.id);
      LNALL = await LN.readAllAsMaster(ids, masterPriv, auth); const c = $("lnCard"); if (c) c.outerHTML = notesCard(); } catch(e) { m.textContent = e.message; } },
  lnZip: () => { const p = kst(); LN.download(`learning-notes-${p.year}${p.month}${p.day}.zip`, LN.zip(LNALL.map(x => ({name: `${x.id}.md`, text: LN.toMd(x.notes, x.id)})))); },
});
