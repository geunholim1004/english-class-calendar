# <앱 이름> — 사용 기술 정리 + 직접 검증 체크리스트

작성: 2026-12-10 (KST) · 기준: `english-class-calendar` main (PR #1 ~ #114) · 짝 문서: `docs/KNOWHOW.md`
> "스킬" = 이 사이트를 만드는 데 쓴 **기술·API·기법**. (지난 대화에서 Claude가 어떤 작업 도구를 썼는지는 저장소에 기록이 남지 않아 여기선 코드에 실제로 들어 있는 것만 적었습니다.)

---

## A. 사용 기술 (코드에서 확인한 것)

### A-1. 기본 뼈대
| 기술 | 어디 | 왜 |
|---|---|---|
| 순수 HTML/CSS/JavaScript (빌드 도구·프레임워크 없음) | 전체 | 서버·빌드 없이 바로 배포, 비용 0 |
| GitHub Pages | 사이트 호스팅 | 무료 호스팅, push = 배포 |
| GitHub Contents API (`api.github.com`) | app.js, hub*.js, coach.js, dram/bio, limits.js | 저장소 5개를 DB처럼 읽고 씀 |
| GitHub fine-grained 토큰 (저장소별 Contents R/W) | 마스터 4개 / 선생님 2개 | 최소 권한 |
| GitHub Issues | english-class-inbox | 허브 자동 신청함 |
| localStorage | 로그인(`eng-class-gh-auth`), 키, 언어, 마지막 아이디 등 | 기기별 설정·토큰 |
| IndexedDB | dram-coach, bio-coach | 목소리·강의 캐시 (토큰 절약) |

### A-2. 보안·암호화 (Web Crypto `crypto.subtle`)
| 기법 | 어디 | 용도 |
|---|---|---|
| PBKDF2(25만 회) + AES-GCM | app.js, hub.js, learn.js | 비밀번호로 사용자 토큰·회원 화면·학습 노트 잠금 |
| RSA-OAEP + AES-GCM | hub.js, learn.js | 신청·송금 링크를 마스터만 열게 |
| HMAC | hub.js | 송금 알림 위조 방지 |
| Content-Security-Policy 메타 태그 | 모든 페이지 | 허용한 주소(github, Gemini, Groq…) 외 연결 차단 |
| noindex/noai 메타, 입력 이스케이프, 값 형식 검증 | 전체 | 수집·XSS 방지 |

### A-3. AI
| 기술 | 모델/주소 | 어디 |
|---|---|---|
| Gemini 텍스트 (REST `generativelanguage`) | `gemini-flash-latest` | 채점·질문·강의 생성 |
| Gemini Live (WebSocket `BidiGenerateContent`) | `gemini-2.5-flash-native-audio-latest`, `gemini-3.1-flash-live-preview` | 실시간 음성 대화 (voice/dram/bio) |
| Gemini TTS | `gemini-tts.js` | 강의 목소리 1회 생성 → ADPCM `.bin` 저장 |
| Groq (`api.groq.com`) | `llama-3.3-70b-versatile` | 폴백 2순위, 채점 3초 넘으면 전환 |
| OpenRouter 무료 | `llama-3.3-70b-instruct`, `gpt-oss-120b` | 폴백 3순위 |
| Anthropic API | `api.anthropic.com` | 글쓰기 코치(coach.html)만, 키 입력 시 |
| 오프라인 채점 | coach.js | 모든 AI 실패 시 |
| 프롬프트 기법 | 내 실수 3개 넣은 문제 생성, 명강사 구조(비유→용어→오개념→암기→퀴즈) | coach.js, bio/dram |

### A-4. 소리·영상·브라우저 API
| API | 어디 | 용도 |
|---|---|---|
| AudioWorklet (`pcm-worklet.js`) | voice/dram/bio | 마이크 PCM → Gemini Live, 응답 PCM 재생 |
| Web Speech `SpeechRecognition` | coach.js, voice-coach | 말 받아쓰기 (크롬) |
| `speechSynthesis` | 거의 전부 | 기기 음성 (무료 폴백, bio-demo 전용) |
| `<video>` 반복 talk/listen 영상 + poster | voice-coach/teachers/video | "화상통화" 느낌 선생님 |
| `getDisplayMedia` + `requestAnimationFrame` | face-anim.js | 탭 소리에 맞춰 사진 입 움직임 (실험) |
| Wake Lock | dram/bio | 강의 중 화면 꺼짐 방지 |
| Service Worker + Cache (`sw.js`, network-first) | 전체 | 앱 설치·자동 업데이트·오프라인 |
| Web App Manifest ×2, `beforeinstallprompt` | pwa.js | 설치 단추, 담당선생님 전용 앱 |
| `intent://` 링크 | install.js, inapp.js | 카톡 → 크롬으로 탈출 |
| CBU 환율 (`cbu.uz`) | app.js, hub.js | USD→UZS |

### A-5. 설계 기법
- **모듈 추가 원칙**: 기존 파일은 거의 안 건드리고 새 폴더/파일 + 단추만 추가.
- **공개 코드 / 비공개 데이터 분리**: 강의·금액·키는 private 저장소.
- **저장형 생성**: AI 결과(목소리·강의)를 한 번 만들어 저장 → 다음부턴 토큰 0.
- **폴백 사다리 + 타임아웃**: 무료 AI 여러 개를 순서대로, 느리면 건너뜀.
- **미리 채우기(prefetch)**: 다음 문제·다음 챕터 목소리를 뒤에서 미리 생성.
- **역할(users.json) ≠ 화면(intro.js TEACHERS)** 분리.

---

## B. 직접 검증 체크리스트

표시: ☐ 확인 전 · 결과란에 ✅/❌ 와 메모. 폰은 **안드로이드 크롬, 아이폰 사파리, 카톡 안 브라우저** 3곳을 권장.

### B-1. 달력·수업료
| # | 무엇 | 어떻게 | 기대 결과 | 결과 |
|---|---|---|---|---|
| 1 | 수업료 단가 | 달력 설정 금액 확인 | 설정 단가와 일치 (README는 옛값) | ☐ |
| 2 | 환율 | CBU 사이트 오늘 값과 비교 | UZS 금액 = 회수 × 단가 × CBU 환율 | ☐ |
| 3 | 2회 남음 알림 | 남은 수업 2회인 날짜로 확인 | 다음 기간 금액·근거 표시 | ☐ |
| 4 | 당일 변경 패널티 | 테스트선생님A로 오늘(KST) 수업 이동 요청 → 마스터 승인 | 보너스 1회 생성 | ☐ |
| 5 | 내 사유 취소 | 마스터로 내 사유 취소 | 1회 차감, 보강 없음 | ☐ |

### B-2. 계정·보안
| # | 무엇 | 어떻게 | 기대 결과 | 결과 |
|---|---|---|---|---|
| 6 | 비로그인 | 시크릿 창으로 사이트 열기 | 로그인 화면만, 데이터 없음 | ☐ |
| 7 | 사용자 관리 잠금 | 학생겸테스트ID로 ⚙ 메뉴 | 👥 사용자 관리 안 보임 | ☐ |
| 8 | 비번 리셋 | 마스터ID → 👥 → 마스터 비번 → 다시 초대 → 새 비번으로 테스트선생님A 로그인 | 성공, 옛 비번 실패 | ☐ |
| 9 | 넓은 토큰 거부 | 선생님 칸에 모든 저장소 권한 토큰 넣기 | 거부 안내 | ☐ |
| 10 | 공개 저장소 | GitHub에서 english-class-access 파일 열기 | 이름·연락처·토큰 평문 없음 | ☐ |
| 11 | 새 기기 | 폰에서 처음 로그인 | 토큰 다시 요구(기기별 저장) | ☐ |

### B-3. AI 코치
| # | 무엇 | 어떻게 | 기대 결과 | 결과 |
|---|---|---|---|---|
| 12 | 폴백 | 코치 설정에서 Gemini 키를 일부러 틀리게 → 채점 | Groq 등 다른 AI로 채점, 사용 AI 표기 | ☐ |
| 13 | 채점 속도 | 훈련 문제 5개 풀기 | 문제 바로 뜸, 채점 ~3초 안 | ☐ |
| 14 | 한도 | 학생 계정으로 10회 넘게 사용 | 11번째 차단 안내 | ☐ |
| 15 | 실시간 대화 | Emma → ▶ 실시간 대화, 중간에 말 끊기 | 여자 목소리, 말풍선 자막, 끊기 됨 | ☐ |
| 16 | 여자 목소리 | Sophie·Clara·Maya·Luna 각각 강의 | 남자 목소리 안 나옴 | ☐ |
| 17 | 중국어 | 🎓 → 🇨🇳 중국어 코치 | 영어 실수 노트에 기록 안 섞임 | ☐ |
| 18 | DRAM 저장형 목소리 | 같은 챕터 두 번 듣기 (두 번째는 비행기 모드 직전) | 두 번째는 바로 재생(토큰 0) | ☐ |
| 19 | 카톡 안 재생 | 카톡에서 링크 열고 DRAM/Bio 강의 | 저장된 목소리 재생 또는 크롬 열기 안내 | ☐ |
| 20 | ✨ 지금 만들기 | DRAM W2 챕터 하나 생성 | 강의 생성·저장, 다시 열어도 있음 | ☐ |
| 21 | Bio 퀴즈 | 일부러 오답 | "딩동댕" 안 나옴, 75점↑이면 다음 난이도 단추 | ☐ |
| 22 | 칭찬춤 | Sophie로 퀴즈 70점↑ / 다른 선생님 70점↑ | Sophie만 춤 | ☐ |
| 23 | 화면 꺼짐 | 폰으로 강의 5분 | 화면 안 꺼짐(Wake Lock) | ☐ |

### B-4. 첫 화면·앱 설치·AI 허브
| # | 무엇 | 어떻게 | 기대 결과 | 결과 |
|---|---|---|---|---|
| 24 | 담당선생님 화면 | `?intro=teacher&web=1` / 테스트선생님B 로그인 후 새로고침 | 담당선생님 전용 화면, 영어, 지원 단추 없음 | ☐ |
| 25 | 일반 환영 | 학생겸테스트ID 로그인 후 로그아웃 → 다시 열기 | 이름 환영 인사 | ☐ |
| 26 | 안드로이드 설치 | 카톡에서 install.html | 크롬 이동 → 설치 창 → 아이콘 Luna+<앱 이름> | ☐ |
| 27 | 아이폰 설치 | 사파리 install.html | 공유→홈 화면 추가 안내 창 | ☐ |
| 28 | 자동 업데이트 | PR 머지 후 설치 앱 다시 열기 | 새 버전 바로 반영 | ☐ |
| 29 | 상단 아이콘 바 | 한/EN 전환, ⚙는 마스터만 | 글자 전환, 다른 계정엔 ⚙ 없음 | ☐ |
| 30 | AI 허브 | 마스터ID / 다른 아이디로 ⚙ → 🤖 | 마스터ID만 열기 단추 | ☐ |
| 31 | 성탄 인사 | `?xmas=1` | 한/영 인사 + 산타 춤, 하루 1번 | ☐ |

---

## C. 더 나은 구현 후보 (검증하며 판단할 것)

| 후보 | 지금 | 개선안 | 기대 효과 | 비용 |
|---|---|---|---|---|
| AI 혼잡 자동 재시도 | PR 92 머지 안 됨 | PR 92 머지 | Gemini 5xx 실패 감소 | 낮음 |
| 키 노출 | 공유 AI 키를 브라우저가 직접 사용 | Cloudflare Worker 등 작은 프록시로 키 숨김 | 키 도용 방지 | 중간 (무료 등급 가능) |
| 데이터 저장 | GitHub 저장소 = DB, 동시 저장 충돌 가능 | Supabase(이미 동의함) | 다중 사용자·실시간 | 중간 |
| 자동 테스트 | 없음 (수동·캡처 확인) | Playwright 스모크 테스트 몇 개 + GitHub Actions | 회귀 버그 조기 발견 | 낮음~중간 |
| 큰 파일 | app.js 2,678줄, bio 1,132줄 | 기능별 파일 분리 | 수정 쉬움 | 중간 |
| 공통 코드 | voice/dram/bio에 pcm-worklet·Live 코드 중복 | 공용 모듈 하나로 | 한 번 고치면 전체 반영 | 중간 |
| 립싱크 | 반복 영상 | 외부 실시간 영상 AI(예: Nuance Labs) 연결 단추 | 자연스러움 | 외부 의존 |
| 결제 | 송금 링크 + 마스터 확인 | 사업자 등록 후 PG(토스페이먼츠·포트원) | 자동 입금 확인 | 높음 |
| 문서 | README 옛 단가 | 현재 단가로 정리 | 혼동 방지 | 매우 낮음 |

검증 팁: 문제를 찾으면 "번호 + 기기 + 화면 캡처"를 보내 주시면 바로 고칠 수 있어요.
