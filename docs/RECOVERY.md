# 영어 수업 달력 · 허브 · AI 코치 — 전체 구조와 복구 설명서

작성: 2026-11-29 (KST) · 기준 코드: `geunholim1004/english-class-calendar` main (PR #1 ~ #28)

이 문서 하나만 있으면 GitHub 계정이나 저장소에 문제가 생겨도 **새 계정·새 저장소로 시스템 전체를 다시 세울 수 있도록** 정리했습니다.

---

## 1. 무엇이 어디에 있나

### 1-1. 저장소 5개 (GitHub `geunholim1004`)

| 저장소 | 공개 | 내용 | 쓰는 사람 |
|---|---|---|---|
| `english-class-calendar` | 공개 | **사이트 코드 전부** (GitHub Pages로 서비스) | 마스터만 |
| `english-class-private` | 비공개 | 전체 달력 데이터·수업료·납부·영수증·로그, 허브 데이터·키 | 마스터만 |
| `english-class-share` | 비공개 | 선생님·학생이 함께 보는 일정, 변경 요청, 피드백, 코치 설정, 프로필, 인터뷰 | 마스터 + 사용자 |
| `english-class-access` | 공개 | 로그인 정보 (**모두 암호화된 상태**), 허브 계정·회원 화면(암호화) | 마스터 + 사용자 |
| `english-class-inbox` | 비공개 | 허브 자동 신청함 (암호화된 신청 = Issues) | 신청자(신청 글쓰기 전용 열쇠) |

사이트 주소: `https://geunholim1004.github.io/english-class-calendar/`
- 달력: `index.html` · 허브: `hub.html` · 글쓰기 코치: `coach.html` · AI 한도: `limits.html` · 음성 코치: `voice-coach/`

### 1-2. 코드 파일 (english-class-calendar)

| 파일 | 역할 |
|---|---|
| `index.html`, `app.js` | 수업 달력·수업료 계산기 (마스터/선생님/학생 화면, 변경 요청, 피드백, Zoom 카드, 정산) |
| `onboard.js` | 처음 로그인한 학생 시작하기(6단계) · 배정 대기 · 인터뷰 담당 시간표 · KST/현지 시간 표시 |
| `hub.html`, `hub.js` | 영어 수업 허브 (등록 신청·승인, 인력풀, 매칭, 결제) |
| `hub-accounts.js` | 허브 👥 계정 관리 (역할·아이디 변경·초대), 📥 자동 신청함 + 장난 신청 대책, 설정 잠금 |
| `hub-backup.js` | 허브 💾 전체 데이터 백업 내려받기 · ♻ 복구 |
| `coach.html`, `coach.js` | AI 영어 글쓰기 코치 (드릴·채점·실수 노트) |
| `limits.html`, `limits.js` | AI 사용 한도 설정 (마스터) |
| `voice-coach/` | AI 음성 코치 (선생님 8명 사진, Gemini Live 실시간 음성, 관심사·OPIc·레벨 테스트, 휴대폰 화면, 자막 숨기기) |
| `voice-coach/interests.js` | 관심사 14개, OPIc 설문 14·돌발 7·롤플레이 3 주제 |
| `voice-coach/teachers/` | 선생님 사진 (`*.jpg` 480px, `thumbs/` 96px, `version.json`) |

### 1-3. 데이터 파일

**english-class-private (마스터만)**
- `state.json` — 달력 전체(설정·수업 상태·변경 기록·추가 수업·정정)
- `payments.json`, 영수증 이미지, `log-archive.json`, `activity-log.json` — 납부·기록·접속 로그
- `hub/data.json` — 허브 인력풀·매칭·장부·결제 설정·초대 코드·마지막 백업 시각
- `hub/keys.json` — 허브 회원별 데이터 키
- `hub/master-key.json` — 마스터 개인키 (신청 링크·신청함 해독) ⚠ 잃으면 기존 신청은 못 엶

**english-class-share (마스터 + 사용자)**
- `schedule.json` — 선생님·학생용 달력 (금액 제외)
- `requests.json` — 수업 변경 요청 (상태 pending/teacherOk/approved/rejected, 자동 반영·되돌리기 기록)
- `feedback.json` — 수업 피드백
- `live.json` — Zoom 입장 표시 (임시)
- `activity.json` — 사용자 활동 (마스터가 열면 private로 옮겨짐)
- `coach-ai.json` — 마스터가 공유한 무료 AI 키 (가려서 저장)
- `coach-limits.json` — AI 사용 한도 · `coach-<아이디>.json` — 코치 사용 기록
- `coach-interests.json` — 음성 코치 관심사·OPIc 설정
- `profiles.json` — 학생 시작하기 정보 (목표·관심사·가능 시간 KST·레벨 테스트 결과)
- `interviews.json` — 인터뷰 열린 시간·예약 · `availability.json` — 인터뷰 담당의 매주 수업 가능 시간

**english-class-access (공개 · 암호문만)**
- `master.json` — 마스터 아이디 + 마스터 토큰(마스터 비밀번호로 암호화)
- `users.json` — 달력 계정 (아이디·이름·역할·상태, 토큰은 각자 비밀번호로 암호화, `renamedFrom`)
- `hub/accounts.json` — 허브 회원 계정 · `hub/master-pub.json` — 마스터 공개키
- `hub/inbox.json` — 자동 신청함 설정(켜짐, 초대 코드 해시, 감춘 신청함 열쇠)
- `hub/p/<아이디>.json` — 허브 회원 화면 (회원 키로 암호화)

### 1-4. 브라우저에만 있는 값 (기기별)
`eng-class-gh-auth`(로그인), `eng-class-teacher-token`(사용자 초대용 토큰), `eng-class-lang`, `edward-coach-secret-v1`(개인 AI 키), `eec_*`(음성 코치 선택) 등. **저장소 백업에 들어가지 않으니** 새 기기에서는 다시 넣어야 합니다.

---

## 2. 계정·권한

| 역할 | 아이디 | 볼 수 있는 것 |
|---|---|---|
| 마스터 | `geunholim1004` (마스터 아이디 로그인) | 전부, 설정, 허브, 백업 |
| 선생님 | `t.danel`, `t.edward`(테스트) | Daniel 수업 달력, 학생 요청 승인, 피드백 쓰기, AI 코치 |
| 수업 학생 | `edward1004` (설정 "이 수업 학생 아이디") | Daniel 수업 달력, 변경 요청, 피드백 보기, AI 코치 |
| 인터뷰 담당 | `edward1004` (설정 "인터뷰 담당 아이디") | 위 + 🎥 학생 인터뷰 카드(시간 열기·확정, 매주 가능 시간) |
| 그 밖의 학생 | 예: `uihee`, 새 아이디 | 시작하기 6단계 → 배정 대기 화면, AI 코치(레벨 테스트·OPIc) |

- 사이트에 특정 아이디만 다르게 다루는 코드는 없음 (예외: 음성 코치 `COACH_EXTRA` = edward1004·uihee 특별 설정, AI 한도 무제한 목록).
- 모든 시간은 **KST로 저장**, 다른 나라에서 보면 옆에 현지 시간 표시.

---

## 3. 구현된 기능 (PR 순서)

| PR | 날짜 | 내용 |
|---|---|---|
| #1 | 11-25 | AI 영어 글쓰기 코치 |
| #2–#9 | 11-28 | AI 음성 코치: 실사 선생님 8명·남녀 목소리·사진 변경(마스터)·실시간 음성(Gemini Live)·대화 기록·글쓰기 훈련 통합·달력 연결·한국어/English |
| #10–#13 | 11-28 | Zoom 카드: 입장 카운트다운·수업 전 AI 코치 연습·선생님 4명·파란 입장 표시·피드백/요청 자리 |
| #14–#16 | 11-28 | 변경 요청: 사유 번역·배지(🤝 사전 합의 요청 / 🎓 학생 요청 / ⚠ 늦은 요청)·알림 일정·되돌리기 요청 |
| #17, #21 | 11-28 | 마스터: 계정 역할 변경, 아이디 변경(마스터 비밀번호 확인) |
| #18 | 11-28 | 음성 코치: 휴대폰·태블릿 자동 배치, 🙈 자막 숨기기 |
| #19 | 11-28 | 음성 코치: 계정별 관심사 → AI 추천 주제, uihee OPIc 연습 |
| #20 | 11-28 | 허브: 👥 계정 관리, 📥 자동 신청함(초대 코드·확인 계산·함정 칸·의심 표시·한 번에 거절·설정 잠금) |
| #22 | 11-28 | 음성 코치·허브에 🗓 수업 달력으로 단추 |
| #23 | 11-28 | 처음 로그인 학생 시작하기, AI 레벨 테스트, 인터뷰(edward1004 담당), KST 표시 |
| #24 | 11-28 | 선생님에게 "학생 요청" 사유 요청이 보이도록 |
| #25 | 11-28 | 자동 반영 **멈춤**(선생님 합의 전) · 관련 문구 숨김 — `app.js`의 `AUTO_APPLY_LIVE=false` |
| #26, #27 | 11-28 | 피드백 작성 대기 · 승인 대기 요청 강조(위로 이동·테두리·배지·칩) |
| #28 | 11-29 | 허브 💾 전체 데이터 백업 · ♻ 복구 |

---

## 4. 백업 방법 (평소)

### 4-1. 데이터 (일주일에 한 번 추천)
1. `hub.html`에 마스터로 로그인 → 홈 아래 **💾 백업 · 복구** 카드
2. **💾 지금 전체 백업 내려받기** → `english-class-backup-YYYYMMDD-HHMM.json` 이 내려받아짐
3. 구글 드라이브 **영어수업 시스템 백업 › 데이터** 폴더에 올리기
   - 이 파일에는 private 저장소 내용(수업료·납부)이 들어 있으니 **공유하지 마세요**.

### 4-2. 코드 (큰 변경 뒤)
- 구글 드라이브 **영어수업 시스템 백업 › 코드** 폴더에
  - `git-history-*.zip` — 안에 `english-class-calendar-*.bundle` (git 전체 기록, 모든 PR 포함)
  - `english-class-calendar-*.zip` — 현재 코드 파일
- Claude에게 "코드 백업 다시 올려줘"라고 하면 최신으로 다시 만들어 올립니다.

---

## 5. 복구 방법

### 상황 A — 데이터 파일 일부가 지워지거나 망가짐 (저장소·계정은 그대로)
1. `hub.html` 마스터 로그인 → 💾 백업 · 복구 → **♻ 백업 파일로 복구…** → 드라이브에서 받은 최신 백업 JSON 선택
2. 방식: **없어진 파일만 되살리기** (추천) 또는 **모든 파일 덮어쓰기**
3. `복구` 입력 → 복구 시작 → 끝나면 새로고침

### 상황 B — 코드 저장소가 망가짐 (공격·실수로 파일 변경)
1. 드라이브의 `git-history-*.zip` 을 내려받아 압축을 풀고:
   ```bash
   git clone -b main english-class-calendar-YYYYMMDD.bundle english-class-calendar
   cd english-class-calendar
   git remote set-url origin https://github.com/geunholim1004/english-class-calendar.git
   git push --force origin main
   ```
2. GitHub › 저장소 › Settings › Pages 가 `main` / root 로 되어 있는지 확인 → 1~2분 뒤 사이트 복구

### 상황 C — GitHub 계정을 새로 만들어야 함 (계정 잠김·도난)
1. 새 계정(예: `newname`)에 저장소 5개를 같은 이름으로 만들기 (공개 여부는 1-1 표 그대로)
2. 코드: 위 B의 명령에서 주소만 `https://github.com/newname/english-class-calendar.git` 로 바꿔 push → Settings › Pages 켜기
3. **마스터 토큰** 만들기 (Fine-grained): 저장소 4개(calendar·private·share·access) 선택, Contents Read and write (+ Pages 필요 시 Administration 없이도 됨)
4. 새 사이트 `https://newname.github.io/english-class-calendar/` → 달력 ⚙ 설정 → 저장소 연결(토큰 입력) → **마스터 아이디 저장**
5. `hub.html` 마스터 로그인 → ♻ 백업 파일로 복구 → **모든 파일 덮어쓰기** (새 저장소라 사실상 전부 씀)
6. **사용자 토큰** 다시 만들기: share·access 두 저장소만, Contents Read and write → 달력 ⚙ 설정 › 사용자 관리에 넣기
   - 계정 비밀번호 상자는 예전 토큰을 담고 있어서 새 계정에선 열려도 권한이 없음 → 허브 👥 계정 관리에서 각 계정 **🔑 비밀번호 초기화(새 등록 코드)** 를 보내 다시 등록하게 함
7. 자동 신청함: `english-class-inbox` 저장소 + Issues 전용 토큰 → 허브 계정 관리 › 🔓 설정 바꾸기 › 열쇠 넣기
8. 사이트 주소가 바뀌었으니 선생님·학생에게 새 주소를 카톡으로 안내

### 상황 D — 마스터 비밀번호를 잊음
- `master.json` 은 마스터 비밀번호로만 열림 → GitHub에서 새 마스터 토큰을 만들어 달력 ⚙ 설정에서 **마스터 아이디를 새 비밀번호로 다시 저장**

### 꼭 지킬 것
- 토큰·비밀번호·백업 JSON 은 **카톡·메일로 보내지 말 것**
- 공격이 의심되면 GitHub › Settings › Developer settings 에서 **모든 토큰 삭제** 후 새로 만들기
- 복구 전에 지금 상태를 한 번 더 백업해 두기

---

## 6. 설정값 메모 (현재)
- 수업: 매주 일요일 17:00 KST, 25분, 선불
- 자동 반영: **멈춤** (`AUTO_APPLY_LIVE=false`, 선생님 합의 후 켬) · 설정 "학생 요청 자동 반영" 기본 30분 전
- 이 수업 학생 아이디: `edward1004` · 인터뷰 담당: `edward1004`
- 피드백 "늦었어요" 기준: 수업 끝나고 48시간 (`FB_LATE_H`)
- AI 한도: 학생 기본 10 · 선생님 기본 5 · 무제한 edward100·edward1004
