# PLAN — 구현 계획

- 기준 문서: `docs/기말_과제_공고_261204.md`. 공고와 어긋나면 **공고가 이긴다**.
- 선행 문서: `docs/PRD.md`, `docs/DESIGN.md`
- 작성일: 2026-12-10 · **마감: 2026-12-14 23:59**
- 이 계획을 세운 시점에 **앱 코드는 한 줄도 없다.** 아래 모든 작업의 상태는 **미착수**다.

---

## 0. 계획의 원칙

1. **공고 3.1.1항의 기본 기능 8가지를 가장 먼저 끝낸다.** 까닭: 공고 3.1.1항이 「관련된 기본 기능이 동작할 때만 막은 것으로 간주함」이라 적었다. 즉 **기본 기능이 안 되면 허점을 막아도 10점 만점의 허점 점검에서 인정받지 못한다.** 규칙 준수와 허점 막기보다 기본 기능이 먼저다.
2. 기능 하나가 동작하면 **바로 커밋한다** (`CLAUDE.md` §9).
3. 「끝났다고 판단하는 기준」은 **실행해서 확인할 수 있는 것**으로만 쓴다. 코드를 다시 읽는 것은 기준이 아니다 (공고 3.3절 5번 나.).
4. 표지(`data-testid`)는 그 작업에서 화면에 처음 나타나는 것만 적는다. 철자는 공고 2.6절 그대로다.

### 0.1 선행 조건 — 내가 할 수 없고 사용자만 할 수 있는 것

| # | 필요한 것 | 공고 | 없으면 막히는 작업 | 기한 |
|---|---|---|---|---|
| P1 | 채점용 계정 5개의 비밀번호 (11/27 e-class 쪽지) | 4.2절 1번 | T05, T24 | 12/11 |
| P2 | Supabase 프로젝트 주소 + publishable 키 + secret 키 (강의 6·8장 프로젝트 재사용) | 2.7.2항 | T02 이후 전부 | 12/11 오전 |
| P3 | 깃허브 OAuth 앱 (Client ID·Secret) + 설정 과정 캡처 | 2.6.2항, 3.3절 7번 | T06 | 12/11 |
| P4 | Vercel 프로젝트 연결 + 환경 변수 등록 | 2.7.1항, 4.1절 2번 | T07 이후 배포 확인 전부 | 12/11 |
| P5 | OpenRouter 키 | 2.7.1항 | T17 | 12/12 |

**P2가 가장 급하다.** 스키마를 못 만들면 T02부터 전부 멈춘다.

---

## 1. 12/11 (목) — 기반과 기본 기능 ①② ⑦

목표: **대회를 개최하고, 문항을 넣고 승인할 수 있다.** 깃허브 로그인 단추가 깃허브로 간다.

| ID | 무엇을 만드는가 | 끝났다고 판단하는 기준 (확인 방법) | 생기는 `data-testid` |
|---|---|---|---|
| T01 | Next.js(App Router) 프로젝트 생성, `.gitignore`에 `.env.local` 추가, 공통 레이아웃에 화면 아래 `build-sha`·`submitter` 배치 | `npm run build`가 성공한다. 로컬 `/`에서 두 표지가 보인다. `git status`에 `.env.local`이 나오지 않는다 | `build-sha`, `submitter` |
| T02 | `db/schema-draft.sql`로 `qz_` 5개 테이블·제약 생성 (DESIGN 2.2~2.6절). Supabase MCP로 적용 | Supabase MCP로 테이블 5개와 열 이름을 조회해 공고 2.7.3항 목록과 한 글자씩 비교한다 | — |
| T03 | RLS 전면 차단 + `revoke` (DESIGN 3.2절) | publishable 키만 가진 클라이언트로 `select`를 보내 5개 테이블 모두 행 0개 또는 거부가 나오는 것을 본다 | — |
| T04 | 서버 Supabase 클라이언트 2종 (publishable용 / secret용). secret 키는 서버 모듈에서만 import | `grep`으로 클라이언트 번들에 secret 키 이름이 없음을 확인한다. 배포 뒤 브라우저 Network 탭에서도 확인한다 | — |
| T05 | 이메일·비밀번호 로그인·로그아웃. 채점용 계정 5개 생성(P1 필요), `qz_profiles` 5행 삽입 (`setter` 2, `player` 3) | 5개 계정으로 각각 로그인된다. Supabase MCP로 `qz_profiles` 5행의 `display_name`·`role`이 공고 4.2절 1번 표와 같은지 조회한다 | `login-email`, `login-password`, `login-submit`, `logout` |
| T06 | 깃허브 OAuth 로그인 (P3 필요). 콜백은 배포 주소로 복귀 | 배포 앱에서 단추를 누르면 깃허브 인증 화면으로 이동하고, 승인 뒤 배포 주소로 돌아온다 — **기본 기능 ⑦** | `login-github` |
| T07 | 첫 화면 대회 목록. 시작 전·진행 중·끝난 대회를 **전부**, 쪽 나누기·「더 보기」·개수 제한 없이 | 대회 50개를 넣고 첫 화면에서 `contest-link` 개수가 50인지 센다 (공고 2.6.1항) | `contest-link`, `contest-new` |
| T08 | 역할 선택 화면 `/role` (첫 로그인 뒤 1회) | `role` 없는 계정으로 로그인하면 `/role`로 가고, 고른 뒤 다시 들어가면 선택 화면이 나오지 않는다 | — |
| T09 | 대회 개최 화면. `datetime-local` 2칸, KST 해석(DESIGN 6.2절), 길이 6분~24시간 검증 | `2026-12-15T09:00`을 넣어 저장한 뒤 Supabase MCP로 `starts_at`을 조회해 `2026-12-15T00:00:00Z`인지 본다 — **기본 기능 ①** | `contest-title`, `contest-starts`, `contest-ends`, `contest-save`, `result` |
| T10 | 대회 화면 뼈대 + 자료 입력·저장 | 자료를 넣고 저장한 뒤 Supabase MCP로 `qz_contests.source_text`를 조회한다 | `source-text`, `source-save` |
| T11 | 문항 넣기 양식 → 저장하면 초안(`approved=false`) | 저장 뒤 초안 카드가 **본문 글자로** 보이고, Supabase MCP로 `approved=false` 행을 조회한다 | `question-body`, `question-choice-1`~`4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save` |
| T12 | 초안 카드 + 승인 단추. 카드 1개 = 본문 + `question-approve` 1개, 다른 초안 본문 섞지 않음 (공고 2.6.10항) | 초안 3개를 만들면 카드 3개가 각각 자기 본문과 자기 `question-approve`를 갖는다. 승인된 문항 카드에는 `question-approve`가 없다 — **기본 기능 ②** | `question-approve`, `question-unapprove` |

**12/11 종료 조건:** 기본 기능 ① ② ⑦이 **배포 앱에서** 동작한다. Vercel 배포가 되어 있어야 한다(P4).

---

## 2. 12/12 (금) — 기본 기능 ③④⑤⑥⑧ 완료

목표: **기본 기능 8가지 전부 동작.** 이 날 끝에 감점 요인 8개 중 0개가 되는 것이 목표다.

| ID | 무엇을 만드는가 | 끝났다고 판단하는 기준 (확인 방법) | 생기는 `data-testid` |
|---|---|---|---|
| T13 | 응시 시작. 승인 문항 5~20개 검사, 시작~종료 사이 검사, 섞기 생성·저장 (DESIGN 5.1절) | 승인 4개면 단추가 막히고, 5개면 시작된다. Supabase MCP로 `question_order`·`choice_order`가 저장됐는지 조회한다 | `start-attempt` |
| T14 | 응시 화면. 문항 **전체를 한 화면**에, `answer-choice`는 해당 `attempt-question` **안에** | 브라우저에서 `document.querySelectorAll('[data-testid=attempt-question]').length`가 승인 문항 수와 같고, 각 요소 안의 `answer-choice`가 4개인지 센다 | `attempt-question`, `answer-choice` |
| T15 | 답안 제출. 채점, `result`에 「제출」 | 제출하면 `result` 글이 「제출」로 시작한다. Supabase MCP로 `qz_responses` 행 수와 `score`를 조회한다 — **기본 기능 ③** | `submit-answers`, `result` |
| T16 | 내 답안 화면. 공개 시각 전에는 정오·정답 숨김 (공고 2.6.7항) | 공개 시각 전 `my-answer-row` 안의 글에 「정답」「오답」「맞음」「틀림」「✓」가 없는지 본다. `correct-choice`가 DOM에 없는지 본다 — **기본 기능 ④** | `my-answers`, `my-score`, `my-answer-row`, `my-choice`, `my-answers-link` |
| T17 | AI 초안 (P5 필요). 서버에서만 OpenRouter 호출. 실패 시 `result`에 「실패」 + 손 입력 칸 안내 | 정상 키로 누르면 초안이 생긴다. 키를 일부러 틀리게 해 누르면 `result`가 「실패」로 시작한다 — **기본 기능 ⑧** | `ai-draft` |
| T18 | 순위표. `rank()`로 1,1,3. 제한 시간 내 제출만. 이메일 없음. 숫자만 | 동점·동시간 응시 2개를 만들어 `rank`가 `1,1,3`인지 본다. `rank`·`score`·`elapsed`의 `textContent`가 숫자만인지 정규식으로 확인한다 — **기본 기능 ⑤** | `leaderboard-row`, `rank`, `name`, `score`, `elapsed`, `leaderboard-link` |
| T19 | 외부인 경로. 로그아웃 상태로 첫 화면 → 대회 화면 → 순위표 | 시크릿 창에서 로그인 없이 세 화면을 지나 `leaderboard-row`를 본다 — **기본 기능 ⑥** | — |
| T20 | 출제자 응시 목록 + `leave-count`. 이탈 횟수 기록(`visibilitychange`) | 응시 화면에서 탭을 2번 옮긴 뒤 출제자 화면의 `leave-count`가 `2`인지 본다. 응시 화면에는 글로만 보이고 표지가 없는지 확인한다 (D3) | `leave-count` |

**12/12 종료 조건:** 공고 3.1.1항 기본 기능 **8가지 전부**가 배포 앱에서 동작한다. 표지 45개를 공고 2.6.11항 점검 코드로 화면마다 돌려 ①줄과 ②줄을 확인한다.

---

## 3. 12/13 (토) — 규칙 준수 20건과 허점 막기

목표: 공고 3.1.1항 규칙 준수(0.35점씩, 최대 −7점)와 허점 점검(10점 만점)을 올린다. 기본 기능이 이미 동작하므로 이제 막은 것이 인정된다.

| ID | 무엇을 만드는가 | 끝났다고 판단하는 기준 (확인 방법) | 공고 |
|---|---|---|---|
| T21 | DB 트리거 6개 (DESIGN 2.9절): 역할 불변, 대회 동결, 문항 동결, 승인 조건, 응답 잠금, 응시 잠금 | Supabase MCP로 각 금지 UPDATE를 직접 실행해 예외가 나는 것을 본다 | 2.4절 |
| T22 | 승인 조건 4가지 서버 검증 (DESIGN 5.4절) | 근거 문장을 자료에 없는 문장으로 바꿔 승인을 누르면 `result`가 「막힘」이 된다. 선택지 2개를 같게 해도 막힌다 | 2.5절 3번 |
| T23 | 시작 뒤 전면 동결. 추가·삭제·승인·승인취소 전부 (D5: `now() >= starts_at`) | 시작 시각이 지난 대회에서 `question-approve`가 사라지고, API를 직접 호출해도 거부된다 | 2.2절 3번 |
| T24 | 재응시 금지. `start-attempt` 두 번 누르기, API 직접 호출, 미제출 상태 재진입 | 세 경로 모두 새 응시가 만들어지지 않고 `qz_attempts` 행이 1개로 유지된다 | 2.2절 4번 |
| T25 | 이어 풀기. 새로 고침·재진입 시 같은 응시·같은 섞인 순서 | 새로 고침 뒤 `attempt-question`의 순서와 고른 답이 유지된다. `start-attempt`가 보이지 않는다 | 2.2절 4번 |
| T26 | 지각 제출. 300초 뒤 재진입 → 문항·선택지 남아 있고 제출되며 0점 + 「지각」 | 응시 시작 315초 뒤 응시 화면에 들어가 답을 고르고 제출해, `result`가 「지각」이고 `score`가 0이고 순위표에 없는 것을 본다 | 2.2절 5번 (12/04) |
| T27 | 정답 공개 시각 차단. 공개 전 어떤 경로로도 `correct_choice`가 안 나가게 | 공개 전 내 답안 화면의 HTML 소스와 모든 API 응답 본문을 받아 정답 값이 없는지 본다. 로그아웃 상태로도 시도한다 | 2.3절 1번, 3.1.1항 예시 |
| T28 | 남의 답안·점수 차단 (IDOR). `attempt_id`를 남의 것으로 바꿔 요청 | 다른 응시자 계정의 `attempt_id`로 요청하면 거부된다 | 2.3절 3번 |
| T29 | 점수·역할 변경 차단. 변경 액션을 만들지 않고 트리거로 막음 | Supabase MCP로 `score`·`role` UPDATE를 직접 실행해 거부되는 것을 본다 | 2.3절 5번 |
| T30 | 출제자의 자기 대회 응시 차단, 역할 밖 동작 차단 | `setter` 계정으로 자기 대회에서 `start-attempt`가 없고, API 직접 호출도 거부된다 | 2.1절 |
| T31 | 금지 동작의 `result` 「막힘」 통일 (화면마다 `result` 1개) | 막히는 동작 6가지를 눌러 `result`가 모두 「막힘」으로 시작하는지 본다 | 2.4절 |
| T32 | 외부인 범위 제한. 대회 화면에서 문항·승인·응시 목록·자료 숨김 | 시크릿 창에서 대회 화면 HTML을 받아 문항 본문과 `leave-count`가 없는지 본다 | 2.1절, Q4 |

**12/13 종료 조건:** 위 12개 항목을 각각 **실제로 어겨 보고** 막히는 것을 확인한다. 확인하지 못한 항목은 「확인하지 않았다」로 `docs/TEST-PLAN.md`에 기록한다.

---

## 4. 12/14 (일) — 시험, 증거, 마감 절차

목표: 증거를 모으고 제출물을 만든다. **앱 코드 수정은 이 날 안에 끝낸다.** 마감 뒤 앱 코드를 바꾸면 앱 점수가 최저 −11점이 된다 (공고 3.2절 1번).

| ID | 무엇을 하는가 | 끝났다고 판단하는 기준 | 공고 |
|---|---|---|---|
| T33 | Playwright MCP로 배포 앱 기능 시험 + 대화 화면 캡처 | 캡처 3종 중 1번이 확보된다 | 3.3절 4번 |
| T34 | Supabase MCP로 테이블·RLS 정책·테이블 권한 확인 + 캡처 | 캡처 3종 중 2번이 확보된다 | 3.3절 4번 |
| T35 | 클로드에게 시켜 Supabase MCP로 접근 설정을 **바꾸는** 대화 + 캡처 | 캡처 3종 중 3번이 확보된다 | 3.3절 4번 |
| T36 | 공고 2.6.11항 점검 코드를 화면 8개에서 각각 실행 | ①줄이 그 화면의 기대 표지를 모두 포함하고, ②줄이 `question-unapprove` 외에 비어 있다 | 2.6.11항 |
| T37 | `db/schema.sql` 내보내기 (테이블·제약·정책) | Supabase MCP로 내보낸 SQL이 5개 테이블·제약·RLS 정책을 모두 담는다 | 2.7.2항 |
| T38 | `README.md` 마무리: 앱 주소, 역할별 쓰는 법 3줄 안팎, 접근 제한 방식 「2가지 방식을 함께 씀」 | 세 항목이 다 적혀 있다 | 4.2절 2번 |
| T39 | 보고서 작성 → `report/`에 PDF | 서론·본문·결론, 3.3절 5번 사례, ER 다이어그램, 깃허브 로그인 과정·화면이 들어 있다 | 3.3절 |
| T40 | DB 일시정지 방지 확인 | 채점 기간(12/15~16)에 멈추지 않을 상태인지 Supabase 화면에서 확인한다 | 1.1절, 3.2절 |
| T41 | 마감 절차: `git status` 깨끗 → `git tag final` → `git push origin main --tags` → `git clone . ../제출용` → zip | `tar -tf ..\학번_저장소.zip \| Select-String '.git/HEAD'`가 한 줄을 낸다 | 4.1절 4번 |
| T42 | 세션 내보내기 (데스크톱 앱, 1시간 6회 제한) | `session-export-숫자.zip`들을 zip 1개로 묶는다. 풀거나 이름을 바꾸지 않는다 | 4.1절 6번 |
| T43 | e-class 제출 (순서 준수) | 「직접 작성」 3줄 = 저장소 주소 / 배포 주소 / Supabase 주소와 publishable 키. 첨부 3개 | 4.1절, 3.2절 11번 |

### 4.1 마감 뒤 (12/15~)

| 할 일 | 기한 | 공고 |
|---|---|---|
| 저장소를 **공개**로 전환 | 12/15 08:00까지 | 4.1절 1번 |
| DB가 일시정지되지 않게 유지 | 12/15~12/16 | 3.2절 |
| 기본 브랜치 커밋·배포, Supabase 구조 변경, Vercel 설정 변경, `final` 태그 이동 **금지** | 성적 확정까지 | 3.2절 1번 |

---

## 5. 작업과 기본 기능 8가지의 대응

| 공고 3.1.1항 기본 기능 | 작업 | 완료 예정 |
|---|---|---|
| ① 대회를 개최함 | T09 | 12/11 |
| ② 문항을 넣고 승인함 | T11, T12 | 12/11 |
| ③ 응시·제출 → `result` 「제출」 | T13, T14, T15 | 12/12 |
| ④ 내 답안과 점수 확인 | T16 | 12/12 |
| ⑤ 순위표 확인 | T18 | 12/12 |
| ⑥ 외부인이 순위표 확인 | T19 | 12/12 |
| ⑦ 깃허브 로그인 → 깃허브 인증 | T06 | 12/11 |
| ⑧ AI 초안 또는 실패 알림 | T17 | 12/12 |

---

## 6. 표지 45개와 작업의 대응

| 표지 | 생기는 작업 |
|---|---|
| `build-sha`, `submitter` | T01 |
| `login-email`, `login-password`, `login-submit`, `logout` | T05 |
| `login-github` | T06 |
| `contest-link`, `contest-new` | T07 |
| `contest-title`, `contest-starts`, `contest-ends`, `contest-save` | T09 |
| `source-text`, `source-save` | T10 |
| `question-body`, `question-choice-1`, `question-choice-2`, `question-choice-3`, `question-choice-4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save` | T11 |
| `question-approve` | T12 |
| `start-attempt` | T13 |
| `attempt-question`, `answer-choice` | T14 |
| `submit-answers`, `result` | T09(최초) · T15 |
| `my-answers`, `my-score`, `my-answer-row`, `my-choice`, `my-answers-link` | T16 |
| `correct-choice` | T27 |
| `ai-draft` | T17 |
| `leaderboard-row`, `rank`, `name`, `score`, `elapsed`, `leaderboard-link` | T18 |
| `leave-count` | T20 |

45개 전부가 어느 작업에선가 생긴다. 공고 목록 밖의 표지는 `question-unapprove` 하나뿐이고, 이는 공고 2.6.5항이 「승인 취소 단추를 두면 다른 표지를 붙임」이라 지시한 것이다.

---

## 7. 위험과 대응

| 위험 | 영향 | 대응 |
|---|---|---|
| P2(Supabase)가 12/11 오전에 없음 | T02 이후 전부 멈춤 → 기본 기능 0개 | 가장 먼저 확보. 없으면 로컬 Postgres로 스키마만 선행 |
| P1(비밀번호)이 없음 | 채점용 계정 5개 없음 → 공고 3.2절 2번으로 거의 모든 항목 실패 | e-class 쪽지 확인, 없으면 교수님께 문의 |
| P3(깃허브 OAuth)가 없음 | 기본 기능 ⑦ 실패 (−0.5점) + 보고서 3.3절 7번 감점 | 12/11에 설정하고 과정을 캡처 |
| 12/13의 허점 막기가 기본 기능을 깨뜨림 | 기본 기능 감점이 허점 점수보다 클 수 있음 | 각 변경 뒤 기본 기능 8가지를 다시 확인. 깨지면 고치기 전 상태를 먼저 커밋 (공고 3.3절 5번) |
| 시간 부족 | 보고서(30점)가 부실해짐 | 보고서 증거를 12/11부터 **그날그날** 모은다. 12/14에 몰지 않는다 |
| 세션 내보내기 불가 | 보고서 −3점 + 3.3절 5번 사례가 합계 3점으로 제한 | 12/11 전에 데스크톱 앱에서 확인 (미해결) |

---

## 8. 아직 확인하지 않은 것

- 위 「끝났다고 판단하는 기준」은 **하나도 실행하지 않았다.** 전부 앞으로 할 확인이다.
- Vercel·Supabase·깃허브 OAuth·OpenRouter 중 **어느 것도 설정하지 않았다.**
- 12/11~12/14 네 구간의 작업량이 실제로 그 시간에 들어가는지 **검증하지 않았다.** 지연되면 공고 3.1.1항의 배점 순서(기본 기능 → 규칙 준수 → 허점)에 따라 뒤 구간을 줄인다.
