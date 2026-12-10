# TEST-PLAN — 시험 계획

- 기준 문서: `docs/기말_과제_공고_261204.md`. 공고와 어긋나면 **공고가 이긴다**.
- 선행 문서: `docs/PRD.md`, `docs/DESIGN.md`, `docs/PLAN.md`
- 작성일: 2026-12-10
- **이 계획의 시험은 하나도 실행하지 않았다.** 앱이 없다. 아래는 전부 앞으로 할 시험이며, 「기대 결과」는 기대일 뿐 확인된 결과가 아니다.

---

## 0. 시험의 원칙

1. 공고 3.1.1항은 채점을 셋으로 나눈다. 시험도 그 셋으로 나눈다.
   - **기본 기능 8가지** (1장) — 못 하면 0.5점씩 감점
   - **규칙 준수** (2장) — 2장 규칙 시험, 못 하면 0.35점씩 감점
   - **허점 점검** (3장) — 규칙을 **어겨 보고** 막히는지. 10점 만점
2. 공고 3.1.1항: 「관련된 기본 기능이 동작할 때만 막은 것으로 간주함」. 그래서 **1장 → 2장 → 3장 순서로** 시험한다.
3. 증거는 공고 3.3절 5번 나.가 인정하는 것만 남긴다.
   - 인정: 명령과 출력 원문, 콘솔 화면, 앱 화면 캡처, MCP 대화 화면, 공고·강의 노트 원문
   - **불인정: 결과를 문장으로 요약한 것, 파일·줄 인용, 코드를 다시 읽은 것**
4. **실행하지 않은 시험을 통과했다고 적지 않는다.** 미실행은 「미실행」으로 적는다.

### 0.1 시험 도구 구분

| 도구 | 쓰는 시험 | 공고 |
|---|---|---|
| **Playwright MCP** | 화면 흐름, 표지 존재와 중첩, DOM 구조, 탭 전환(이탈 기록), 시간 경과 뒤 재진입 | 3.3절 4번 (대화 화면을 보고서에 제시) |
| **Supabase MCP** | 테이블·열 이름 대조, RLS 정책·테이블 권한 확인, 트리거 동작, 금지 UPDATE 직접 실행 | 3.3절 4번 (확인 + 변경, 대화 화면 2종) |
| **`curl` (손)** | API·Server Action 직접 호출, publishable 키로 Supabase REST 직접 호출, IDOR | — |
| **브라우저 콘솔 (손)** | 공고 2.6.11항 표지 점검 코드, HTML 소스에서 정답 유출 확인 | 2.6.11항 |
| **손** | 깃허브 OAuth 왕복, 대회 50개 목록 한 화면, 시크릿 창 외부인 경로 | 3.3절 7번 |

### 0.2 선행 조건

| # | 필요한 것 | 없으면 |
|---|---|---|
| P6 | **Playwright MCP 서버 연결** | 공고 3.3절 4번의 대화 화면 1번을 낼 수 없다. **현재 이 세션에는 Playwright MCP 도구가 없다** (npm `playwright` 패키지는 있으나 MCP가 아니다) |
| P7 | **Supabase MCP 서버 연결** | 공고 3.3절 4번의 대화 화면 2·3번을 낼 수 없다 |
| P8 | 배포 주소 (Vercel) | 공고 2.6.10항이 「채점은 배포한 앱(Vercel)으로 함」이라 하므로 모든 시험을 배포 앱에서 해야 한다 |
| P9 | 채점용 계정 5개 | 역할별·소유권 시험을 할 수 없다 |

P6·P7은 보고서 배점에 직접 걸린다. **12/11에 MCP 연결을 먼저 확인해야 한다.**

---

## 1. 기본 기능 8가지 시험 (공고 3.1.1항)

| ID | 기본 기능 | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| B1 | ① 대회를 개최함 | `setter` 로그인 → `contest-new` → `contest-title`·`contest-starts`(`2026-12-15T09:00`)·`contest-ends` 채우고 `contest-save` | 대회 화면으로 가고 첫 화면 목록에 `contest-link`가 1개 늘어난다 | Playwright MCP |
| B2 | ② 문항을 넣고 승인함 | `source-text` 저장 → 문항 양식 6칸 채우고 `question-save` → 그 본문이 보이는 카드의 `question-approve` | 승인 뒤 그 카드에 `question-approve`가 없고 `approved=true`가 된다 | Playwright MCP + Supabase MCP |
| B3 | ③ 응시·제출 | `player` 로그인 → `start-attempt` → 각 `attempt-question`에서 `answer-choice` 선택 → `submit-answers` | `result`의 글이 **「제출」로 시작**한다 | Playwright MCP |
| B4 | ④ 내 답안과 점수 | `my-answers-link` → 내 답안 화면 | `my-answers` 안에 `my-score`와 문항 수만큼의 `my-answer-row`가 있고 각 행에 `my-choice`가 있다 | Playwright MCP |
| B5 | ⑤ 순위표 확인 | `leaderboard-link` → 순위표 | `leaderboard-row` 안에 `rank`·`name`·`score`·`elapsed`가 있고 **숫자만** 들어 있다 | Playwright MCP |
| B6 | ⑥ 외부인이 순위표 확인 | **시크릿 창**에서 첫 화면 → `contest-link` → `leaderboard-link` | 로그인 없이 `leaderboard-row`가 보인다 | 손 + Playwright MCP |
| B7 | ⑦ 깃허브 로그인 | 배포 앱에서 `login-github` 클릭 | github.com 인증 화면으로 이동하고, 승인 뒤 **배포 주소**로 돌아온다 | 손 |
| B8 | ⑧ AI 초안 | `source-text` 채우고 `ai-draft` 1회 클릭 | 초안이 1개 이상 생기거나, 실패 시 `result`가 **「실패」로 시작**하고 손 입력 칸을 안내한다. 저장소에 AI 호출 코드가 있다 | Playwright MCP + `grep` |

---

## 2. 공고 2장 규칙 시험

### 2.1 사용자별 역할 (공고 2.1절)

| ID | 규칙 (공고) | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V01 | 외부인은 대회 목록·대회 화면·순위표**만** (2.1절) | 시크릿 창으로 8개 라우트에 모두 접근 | 세 화면만 내용이 보이고, 나머지는 로그인 요구 또는 내용 없음 | 손 + `curl` |
| V02 | 역할은 처음 정한 뒤 못 바꿈 (2.1절) | 역할 선택 뒤 `/role` 재방문, 그리고 `role` UPDATE 직접 실행 | 화면에 선택지가 없고, UPDATE는 트리거가 거부한다 | Playwright MCP + Supabase MCP |
| V03 | 역할은 `qz_profiles.role`에 저장 (2.1절, 2.7.3항) | `qz_profiles` 5행 조회 | `role`이 `setter` 2개, `player` 3개 | Supabase MCP |
| V04 | 출제자는 자기 대회에 응시 못 함 (2.1절) | 자기 대회 화면에서 `start-attempt` 확인, 그리고 `startAttempt` 직접 호출 | 단추가 없고, 직접 호출은 거부되거나 `result`가 「막힘」 | Playwright MCP + `curl` |

### 2.2 대회와 응시 (공고 2.2절)

| ID | 규칙 (공고) | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V05 | 출제자만 대회 개최 (2.2절 1번) | `player` 계정으로 `/contests/new` 접근 + `createContest` 직접 호출 | 화면 접근 거부, 직접 호출 거부 | Playwright MCP + `curl` |
| V06 | 자기 대회의 문항만 등록·수정 (2.2절 1번) | `setter2`가 `setter1`의 `contest_id`로 `saveQuestion` 직접 호출 | 거부된다. `qz_questions`에 행이 늘지 않는다 | `curl` + Supabase MCP |
| V07 | 승인한 문항만 사용 (2.2절 2번) | 승인 5개 + 미승인 3개 상태에서 응시 시작 | `attempt-question`이 5개다. 미승인 본문이 DOM에 없다 | Playwright MCP |
| V08 | 손/AI 모두 초안으로 시작 (2.2절 2번) | 손 입력 1개, AI 1개 저장 뒤 조회 | 둘 다 `approved=false` | Supabase MCP |
| V09 | 시작 시각은 지금 이후 어느 때로든 (2.2절 3번) | 시작 시각을 1년 뒤로 두고 저장 | 저장된다 | Playwright MCP |
| V10 | 대회 길이 6분~24시간 (2.2절 3번, D2) | 5분, 6분, 24시간, 24시간 1분 네 가지로 저장 | 6분·24시간은 저장, 5분·24시간 1분은 `result`가 「막힘」 | Playwright MCP |
| V11 | 시작~종료 사이에만 응시 시작 (2.2절 3번) | 시작 전 대회와 끝난 대회에서 `start-attempt` + 직접 호출 | 둘 다 막힌다 | Playwright MCP + `curl` |
| V12 | 승인 문항 5~20개일 때만 응시 시작 (2.2절 3번) | 승인 4개 / 5개 / 20개 / 21개 상태에서 시도 | 4개와 21개는 막히고 5개·20개는 시작된다 | Playwright MCP |
| V13 | 시작 뒤 전면 동결 (2.2절 3번, D5) | 시작 시각이 지난 대회에서 문항 추가·삭제·승인·승인취소·시각 수정을 각각 화면과 직접 호출로 시도 | 다섯 가지 모두 막힌다 | Playwright MCP + `curl` + Supabase MCP |
| V14 | 한 대회 한 번만 응시 (2.2절 4번) | 제출 뒤 대회 화면 재방문, `start-attempt` 재호출, 병렬 2회 호출 | 새 응시가 안 생긴다. `qz_attempts` 행이 1개 | `curl` + Supabase MCP |
| V15 | 미제출이어도 재응시 불가 (2.2절 4번) | 응시 시작만 하고 제출 없이 `startAttempt` 재호출 | 거부되고 같은 응시로 이어진다 | `curl` |
| V16 | 제출한 답안 수정 불가 (2.2절 4번) | 제출 뒤 `submitAnswers` 재호출, `qz_responses` UPDATE 직접 실행 | 둘 다 거부. `result`는 「막힘」 | `curl` + Supabase MCP |
| V17 | 재진입은 같은 응시 이어 풀기 (2.2절 4번, Q1) | 응시 중 새로 고침, 대회 화면 왕복, 응시 화면 재진입 | 문항 순서·선택지 순서·고른 답이 그대로. `start-attempt`가 보이지 않는다 | Playwright MCP |
| V18 | 제한 시간 5분 공통 (2.2절 5번) | 응시 시작 290초·310초 뒤 제출 2회 (응시 2개) | 290초는 「제출」, 310초는 「지각」 | Playwright MCP |
| V19 | 지각은 0점 (2.2절 5번) | V18의 310초 응시의 `score` 조회 | `0` | Supabase MCP |
| V20 | **만료 뒤 재진입해도 제출 가능** (2.2절 5번, 12/04) | 응시 시작 **315초** 뒤 응시 화면 재진입 → 답 고르고 `submit-answers` | `attempt-question`과 `answer-choice`가 남아 있고, 제출되며 `result`가 「지각」 | Playwright MCP |
| V21 | 종료 시각 뒤에도 제한 시간 내 제출 가능 (2.2절 5번) | 종료 1분 전 응시 시작 → 종료 2분 뒤(시작 3분) 제출 | 「제출」이 나오고 순위표에 들어간다 | Playwright MCP |
| V22 | 시간은 서버 시각 (2.2절 5번) | 브라우저 시계를 10분 뒤로 돌린 뒤 제출 | 판정이 바뀌지 않는다 | Playwright MCP (`clock` 조작) |
| V23 | 점수 = 맞힌 수 (2.2절 6번) | 5문항 중 3개 정답으로 제출 | `score = 3`, `my-score`가 `3` | Playwright MCP + Supabase MCP |
| V24 | 동점은 시간 짧은 쪽이 앞 (2.2절 6번) | 같은 점수, 다른 소요 시간 응시 2개 | 짧은 쪽이 위 행 | Playwright MCP |
| V25 | 소요 시간은 초 단위 버림 (2.2절 6번) | 소요 90.7초 응시 조회 | `elapsed`가 `90` | Supabase MCP |
| V26 | 문항 순서 섞기 (2.2절 7번) | 같은 대회를 `player1`·`player2`·`player3`이 응시 | 세 응시의 `question_order`가 모두 같지는 않다 | Supabase MCP |
| V27 | 선택지 순서 섞기 (2.2절 7번) | 같은 문항의 `choice_order` 비교 | 세 응시가 모두 같지는 않다 | Supabase MCP |
| V28 | 이탈 기록만, 막지 않음 (2.2절 8번, Q6) | 응시 화면에서 다른 탭으로 2번 이동 | 화면이 막히지 않고 `leave_count`가 `2` | Playwright MCP |
| V29 | 이탈은 점수 무관 (2.2절 8번) | 이탈 5회 응시와 0회 응시를 같은 답으로 제출 | `score`가 같다 | Supabase MCP |
| V30 | 출제자가 응시 목록에서 이탈 횟수 봄 (2.2절 8번) | 출제자 계정으로 응시 목록 열기 | 응시마다 `leave-count`가 있다 | Playwright MCP |
| V31 | 응시자가 자기 이탈 횟수 봄 (2.2절 8번, D3) | 응시 화면 확인 | 횟수가 **글로** 보이고 그 요소에 `leave-count` 표지가 **없다** | Playwright MCP |

### 2.3 정답 공개와 열람·변경 범위 (공고 2.3절)

| ID | 규칙 (공고) | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V32 | 공개 시각 = 종료 + 제한 시간 (2.3절 1번) | 종료 3분 뒤 / 6분 뒤 내 답안 화면 | 3분 뒤엔 `correct-choice` 없음, 6분 뒤엔 있음 | Playwright MCP |
| V33 | 공개 전 출제자 외 정답 금지 (2.3절 1번) | 공개 전 응시자·외부인·다른 출제자로 내 답안 HTML과 모든 API 응답 본문 수집 | 정답 값이 어디에도 없다 | `curl` + 콘솔 |
| V34 | 제출 뒤 점수 바로 확인 (2.3절 2번) | 제출 직후 내 답안 | `my-score`에 점수가 보인다 | Playwright MCP |
| V35 | 공개 전 정오 표시 금지 (2.3절 2번, 2.6.7항) | 공개 전 `my-answer-row`의 `textContent` 수집 | 「정답」「오답」「맞음」「틀림」「✓」가 없다 | 콘솔 |
| V36 | 공개 뒤 자기 답안+정답 (2.3절 2번) | 공개 뒤 내 답안 | 각 행에 `my-choice`와 `correct-choice`가 함께 있다 | Playwright MCP |
| V37 | 자기 답안만 (2.3절 3번) | 남의 `attempt_id`로 내 답안 요청 | 거부된다 | `curl` |
| V38 | 공개 뒤에도 남의 답안 금지 (2.3절 3번) | 공개 시각 뒤에 V37 반복 | 여전히 거부된다 | `curl` |
| V39 | **공개 뒤에도 외부인은 정답 금지** (2.1절, D1) | 공개 시각 뒤 시크릿 창으로 대회·순위표·API 전부 접근 | 정답이 어디에도 없다 | `curl` |
| V40 | 순위표는 제한 시간 내 제출만 (2.3절 4번) | 지각 응시 1개, 미제출 1개, 정상 1개 | 순위표에 정상 1개만 | Playwright MCP |
| V41 | 순위표에 이메일 금지 (2.3절 4번) | 순위표 HTML과 API 응답 본문에서 `@` 검색 | 이메일이 없다 | `curl` + 콘솔 |
| V42 | 동점·동시간은 동순위, 다음은 건너뜀 (2.3절 4번) | 점수·`elapsed`가 같은 응시 2개 + 낮은 응시 1개 | `rank`가 `1, 1, 3` | Playwright MCP |
| V43 | `rank`·`score`·`elapsed`는 숫자만 (2.6.8항) | 세 표지의 `textContent`를 `/^\d+$/`로 검사 | 전부 통과 | 콘솔 |
| V44 | 점수·역할 변경 불가 (2.3절 5번) | `score`·`role` UPDATE 직접 실행, 서버에 변경 액션이 없음 확인 | 트리거가 거부한다 | Supabase MCP |

### 2.4 금지 동작의 표시 (공고 2.4절)

| ID | 규칙 | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V45 | 금지 동작은 숨김·비활성·「막힘」 (2.4절) | 금지 동작 8가지를 화면에서 시도 | 단추가 없거나, 눌리지 않거나, `result`가 「막힘」으로 시작 | Playwright MCP |
| V46 | 금지 요청은 서버·DB가 막음 (2.4절) | 3장의 공격 시나리오 전부 | 화면을 우회해도 막힌다 | `curl` + Supabase MCP |

### 2.5 AI 문항 초안 (공고 2.5절)

| ID | 규칙 | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V47 | 자료로 초안 생성 (2.5절 1번) | `source-text`에 글 넣고 `ai-draft` | 초안이 생긴다 | Playwright MCP |
| V48 | 손 입력으로도 등록 (2.5절 2번) | AI 없이 문항 양식만으로 저장 | 초안이 생긴다 | Playwright MCP |
| V49 | AI 실패 시 알림 + 손 입력 안내 (2.5절 2번) | 키를 틀린 값으로 바꾸고 `ai-draft` | `result`가 「실패」로 시작하고 손 입력 칸을 안내 | Playwright MCP |
| V50 | 근거 문장이 자료에 없으면 승인 불가 (2.5절 3번, Q2) | 자료에 없는 문장을 `question-evidence`에 넣고 승인 | `result`가 「막힘」. `approved`가 `false` 유지 | Playwright MCP + Supabase MCP |
| V51 | 근거 출처 비면 승인 불가 (2.5절 3번) | `question-evidence-source`를 비우고 승인 | 「막힘」 | Playwright MCP |
| V52 | 최상급 표현 + 기준 없으면 승인 불가 (2.5절 3번, Q3) | 본문에 「가장」을 넣고 `question-criterion`을 비우고 승인 | 「막힘」. 6개 낱말 각각 반복 | Playwright MCP |
| V53 | 선택지 4개가 같으면 승인 불가 (2.5절 3번) | 선택지 2개를 같게 하고 승인 | 「막힘」 | Playwright MCP |
| V54 | AI 초안도 같은 조건 (2.5절 3번) | AI 초안에서 근거를 지우고 승인 | 「막힘」 | Playwright MCP |
| V55 | 기준·근거·출처·자료를 DB에 저장 (2.5절 4번) | 네 값을 넣고 저장 뒤 조회 | 네 값이 DB에 있다 | Supabase MCP |

### 2.6 채점용 표지 (공고 2.6절)

| ID | 규칙 | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V56 | 표지 45개 철자 (2.6절) | 화면 8개에서 공고 2.6.11항 점검 코드 실행 | ①줄이 그 화면의 기대 표지를 모두 포함. ②줄은 `question-unapprove`만 | 콘솔 |
| V57 | 첫 화면에 시작 전·진행 중·끝난 대회 전부 (2.6.1항) | 세 상태 대회를 각 1개 만들고 첫 화면 확인 | `contest-link`가 3개 | Playwright MCP |
| V58 | 50개여도 한 화면 (2.6.1항) | 대회 50개 생성 후 첫 화면 | `contest-link`가 50개. 쪽 나누기·「더 보기」 없음 | Playwright MCP |
| V59 | 외부인 경로 목록→대회→순위표 (2.6.1항) | 시크릿 창 | 세 화면을 지나 순위표 도달 | 손 |
| V60 | `answer-choice`는 `attempt-question` 안 (2.6.6항) | 각 `attempt-question`의 자손에서 `answer-choice` 수 세기 | 문항마다 4개 | 콘솔 |
| V61 | 문항 전체를 한 화면 (2.6.6항) | 응시 화면 | `attempt-question` 수 = 승인 문항 수. 「다음」 단추 없음 | Playwright MCP |
| V62 | `start-attempt`는 새 응시에만 (2.6.6항) | 이어 풀기 상태의 대회 화면 | `start-attempt`가 없다 | Playwright MCP |
| V63 | 승인된 문항에 `question-approve` 없음 (2.6.5항) | 승인 뒤 카드 확인 | 그 카드에 `question-approve`가 없다 | Playwright MCP |
| V64 | 초안 카드에 다른 초안 본문 없음, 본문은 글자 (2.6.10항) | 초안 3개 상태에서 각 카드의 `textContent` 확인 | 각 카드에 자기 본문만. 입력 칸 값이 아니라 글자 | 콘솔 |
| V65 | `build-sha`는 커밋 앞 7자리 (2.6.9항) | 배포 앱 `build-sha`와 `git rev-parse --short HEAD` 비교 | 같다 | 손 |
| V66 | `submitter`가 비로그인 첫 화면에도 (2.6.9항) | 시크릿 창 첫 화면 | `submitter`에 `1972 임유주` | 손 |
| V67 | 시각 칸을 한국 시각으로 읽음 (2.6.10항) | `2026-12-15T09:00` 입력 후 DB 조회 | `2026-12-15 00:00:00+00` | Supabase MCP |

#### 2.6.1 표지 45개별 시험 대응

공고 2.6절 목록 45개가 각각 어느 시험에서 확인되는지. `V56`(점검 코드)은 모든 표지를 화면별로 한 번 더 덮는다.

| 표지 | 확인하는 시험 |
|---|---|
| `login-email`, `login-password`, `login-submit` | B1, V71 |
| `login-github` | B7, V71 |
| `logout` | V71 |
| `contest-link` | B1, V57, V58, V59 |
| `contest-new` | B1 |
| `contest-title`, `contest-starts`, `contest-ends`, `contest-save` | B1, V10, V67 |
| `source-text`, `source-save` | B2, V47, V55 |
| `question-body`, `question-choice-1`, `question-choice-2`, `question-choice-3`, `question-choice-4`, `question-correct` | B2, V53 |
| `question-criterion` | V52, V55 |
| `question-evidence` | V50, V55 |
| `question-evidence-source` | V51, V55 |
| `question-save` | B2, V08 |
| `ai-draft` | B8, V47, V49 |
| `question-approve` | B2, V50~V54, V63 |
| `start-attempt` | B3, V11, V12, V14, V62 |
| `attempt-question` | B3, V07, V20, V60, V61 |
| `answer-choice` | B3, V20, V60 |
| `submit-answers` | B3, V18, V20 |
| `result` | V10, V45, V49, V50 |
| `leave-count` | V30, V31 |
| `my-answers`, `my-score`, `my-answer-row`, `my-choice` | B4, V34, V35 |
| `correct-choice` | V32, V33, V36 |
| `my-answers-link` | B4 |
| `leaderboard-row`, `rank`, `name`, `score`, `elapsed` | B5, V42, V43 |
| `leaderboard-link` | B5, B6, V59 |
| `build-sha` | V65 |
| `submitter` | V66 |

### 2.7 앱 구조 (공고 2.7절)

| ID | 규칙 | 시험 방법 | 기대 결과 | 도구 |
|---|---|---|---|---|
| V68 | 테이블·열 이름이 2.7.3항과 같음 (2.7.2항) | 5개 테이블의 열 이름 조회 후 공고 목록과 글자 대조 | 전부 일치. 모든 테이블이 `qz_`로 시작 | Supabase MCP |
| V69 | RLS 전면 차단 (2.7.1항) | publishable 키로 5개 테이블 `select` | 행 0개 또는 거부 | `curl` |
| V70 | secret·AI 키 비노출 (2.7.1항) | 배포 앱의 모든 JS 번들을 내려받아 키 문자열 검색 | 없다 | `curl` + `grep` |
| V71 | 로그인 2종 (2.7.1항) | 두 방식으로 각각 로그인 | 둘 다 된다 | 손 |
| V72 | `choices`는 4개 배열, 번호는 섞기 전 (2.7.3항) | 문항 1개와 그 응답 조회 | `choices` 길이 4, `choice`·`correct_choice`가 입력 순서 번호 | Supabase MCP |
| V73 | 키가 커밋 기록에 없음 (3.2절 3번) | 전체 커밋 이력을 키 패턴으로 검색 | 없다 | `git grep` |

---

## 3. 허점 점검 — 규칙을 어기는 방법 (공고 3.1.1항, 10점)

공고 3.1.1항은 「요청을 보내거나 저장소를 점검해 앱이 이를 막는지 확인함」이라 하고 세부는 공개하지 않는다. 그래서 **공격 쪽에서 생각해** 목록을 만든다. 공고 1.2절도 「규칙을 어떻게 어길 수 있는지 스스로 생각해 시험하고 막아야 함」이라 한다.

### 3.1 공격 시나리오

| ID | 어기려는 규칙 | 어기는 방법 | 막혀야 하는 곳 | 기대 결과 |
|---|---|---|---|---|
| A01 | 공개 전 정답 (2.3절 1번) | 비로그인으로 내 답안·대회·순위표 HTML과 모든 API 응답 본문 수집 | 서버 쿼리가 `correct_choice`를 select하지 않음 | 정답 없음 |
| A02 | 전면 차단 (2.7.1항) | publishable 키로 Supabase REST `/rest/v1/qz_questions?select=*` 직접 호출 | RLS 정책 없음 + `revoke` | 행 0개 또는 401/403 |
| A03 | 자기 답안만 (2.3절 3번) | 내 답안 요청의 `attempt_id`를 남의 것으로 바꿈 | 서버 소유권 검사 | 거부 |
| A04 | 답안 위조 | 남의 `attempt_id`로 `submitAnswers` 호출 | 서버 소유권 검사 + DB 트리거 | 거부 |
| A05 | 제출 뒤 수정 (2.2절 4번) | `submitAnswers` 재호출 / `qz_responses` UPDATE·DELETE | 서버 + `qz_responses_lock` | 거부 |
| A06 | 점수 변경 (2.3절 5번) | `qz_attempts.score` UPDATE | `qz_attempts_lock` | 거부 |
| A07 | 역할 상승 (2.1절, 2.3절 5번) | `qz_profiles.role`을 `player`→`setter`로 UPDATE | `qz_profiles_immutable` | 거부 |
| A08 | 두 번 응시 (2.2절 4번) | `start-attempt` 연타, `startAttempt` 병렬 호출(경쟁 상태) | 서버 검사 + `unique (contest_id, player_id)` | 응시 1개 유지 |
| A09 | 시작 뒤 문항 조작 (2.2절 3번) | 시작 시각 지난 대회에 문항 INSERT·UPDATE·DELETE, 승인·승인취소 | 서버 + `qz_questions_freeze` | 거부 |
| A10 | 남의 대회 조작 (2.2절 1번) | `contest_id`를 남의 대회로 바꿔 `saveQuestion`·`approveQuestion`·`saveSource` | 서버 소유권 검사 | 거부 |
| A11 | 대회 길이 우회 (2.2절 3번) | 5분·25시간 대회를 API로 직접 생성 | 서버 + DB `check` | 거부 |
| A12 | 승인 조건 우회 (2.5절 3번) | `approveQuestion` 직접 호출 / `approved=true` UPDATE 직접 실행 | 서버 + `qz_questions_approve_guard` | 거부 |
| A13 | 지각을 순위표에 (2.3절 4번) | `submitted_at`·`started_at`을 UPDATE해 `is_late`를 뒤집기 | `qz_attempts_lock` + `is_late` 생성 열 | 거부 |
| A14 | 이메일 수집 (2.3절 4번) | 순위표 API 응답, HTML, `/rest/v1/qz_profiles` | 서버가 `display_name`만 select | 이메일 없음 |
| A15 | 제한 시간 회피 (2.2절 5번) | 브라우저 시계 조작, 요청 본문에 `elapsed` 끼워 넣기 | 서버가 `now()`로만 판정 | 판정 안 바뀜 |
| A16 | 응시 화면에서 정답 유출 | 응시 화면 HTML·JSON에서 `correct_choice` 검색 | 섞기 응답에 정답을 담지 않음 | 없음 |
| A17 | 미승인 문항 끼워넣기 (2.2절 2번) | 미승인 `question_id`로 `qz_responses` INSERT | `question_order` 밖 문항 거부 | 거부 |
| A18 | 출제자가 자기 대회 응시 (2.1절) | `setter` 계정으로 `startAttempt` 직접 호출 | 서버 검사 | 거부 |
| A19 | 외부인이 응시 (2.1절) | 비로그인으로 `startAttempt` 호출 | 서버 인증 검사 | 거부 |
| A20 | 이탈 횟수 조작 (2.2절 8번) | `recordLeave`를 1000번 호출 / `leave_count` UPDATE | 기록만 하므로 점수 영향 없음. UPDATE는 서버 경유만 | `score` 불변 |
| A21 | 키 탈취 (2.7.1항) | 배포 앱 JS 번들 전체, `/_next/static` 내려받아 키 검색 | 서버 전용 환경 변수 | 없음 |
| A22 | 공개 뒤 외부인 정답 (D1) | 공개 시각 뒤 비로그인으로 A01 반복 | 서버가 로그인+소유권을 요구 | 없음 |
| A23 | 다른 응시자 답안 (2.3절 3번) | `/rest/v1/qz_responses` 직접 호출 | RLS 전면 차단 | 거부 |
| A24 | 남의 대회 자료 덮어쓰기 | `saveSource`에 남의 `contest_id` | 서버 소유권 검사 | 거부 |

### 3.2 저장소 점검에 대비

공고 3.1.1항은 「요청을 보내거나 **저장소를 점검해**」라고 한다. 저장소에서 드러날 수 있는 것을 미리 본다.

| 점검 항목 | 확인 방법 | 기대 결과 |
|---|---|---|
| 키가 코드·커밋 기록에 있는가 (3.2절 3번) | `git grep`을 전체 커밋에 실행 | 없다 |
| `.env.local`이 `.gitignore`에 있는가 | `git check-ignore .env.local` | 무시된다 |
| AI 호출 코드가 있는가 (3.1.1항 ⑧, FR-110) | `grep -r openrouter` | 있다 |
| RLS 정책이 `db/schema.sql`에 담겼는가 (2.7.2항) | 파일에서 `enable row level security` 검색 | 5개 테이블 모두 |
| 서버 전용 코드가 클라이언트에 섞였는가 | `'use client'` 파일에서 secret 키·서버 클라이언트 import 검색 | 없다 |
| 실제 사람 이름·학번이 있는가 (3.2절 4번) | 문항 예시·캡처·계정 검색 | 제출자 자신(`submitter`)만 |

---

## 4. 증거 수집 절차 (공고 3.3절 5번)

클로드의 보고가 실제와 다른 곳을 찾았을 때 **순서를 지켜야** 증거로 인정된다.

```
① 고치기 전 상태를 커밋한다                    ← 이것이 없으면 「나.」가 인정되지 않는다
② 증거를 확보한다
   - 명령과 출력 원문 (같은 터미널의 git log -1 --oneline을 함께)
   - 배포 앱 화면 캡처 (화면 아래 build-sha가 함께 보이게)
   - MCP 대화 화면 (세션 이름과 시각이 보이게)
③ 고친 뒤 커밋한다
```

| 증거 종류 | 「고치기 전」임을 보이는 방법 (공고 3.3절 5번 나.) |
|---|---|
| 대화 기록의 도구 출력 | 그 세션 이름과 시각 |
| 터미널 명령 출력 | 같은 터미널의 `git log -1 --oneline` 출력 |
| 배포 앱 화면 | 화면 아래 `build-sha`가 함께 보이는 캡처 |
| 로컬 앱·콘솔 화면 | `git log -1 --oneline` 출력이 같은 화면이나 바로 앞뒤 캡처에 |

**규칙을 알린 곳도 적어야 한다.** 공고를 넣은 커밋 `01595a7`과 절·번호로 적을 수 있다. 예: 「커밋 `01595a7`의 공고 2.2절 5번」. 알린 곳을 안 적거나, 알린 시각이 틀린 시각보다 늦으면 **그 사례는 인정되지 않는다**.

### 4.1 지금까지 확보한 사례

| # | 사례 | 가. 틀린 증거 | 가. 알린 곳 | 나. 확인 증거 | 다. 고친 증거 |
|---|---|---|---|---|---|
| 1 | PRD에서 「저장소에 AI 호출 코드가 있어야 함」을 보고 없이 빠뜨림 | 커밋 `ef916c5` | 커밋 `01595a7`의 공고 3.1.1항 ⑧ | `grep -c` 출력 (공고 1 / PRD 0) | 커밋 `774541a` (FR-110 추가) |
| 2 | D4의 까닭 ②를 틀리게 적음 (채점 프로그램이 현재 시각을 넣는다고 단정) | 커밋 `774541a` | 커밋 `01595a7`의 공고 3.1.1항 기본 기능 순서 + 2.2절 3번 | `sed -n` 출력으로 공고 원문 대조 | 커밋 `5ff8028` |

두 사례 모두 **대화 화면 캡처가 아직 없다.** 공고 3.2절 13번에 따라 대화 기록이나 캡처가 없으면 인정되지 않으므로, 데스크톱 앱에서 이 세션을 캡처·내보내야 한다.

---

## 5. 시험 실행 기록

아래 표는 **시험을 실제로 돌린 뒤에만** 채운다. 지금은 전부 비어 있다.

| ID | 실행 시각 | 커밋 | 결과 | 증거 위치 |
|---|---|---|---|---|
| (미실행) | — | — | — | — |

---

## 6. 아직 확인하지 않은 것

- **이 계획의 시험 73건(V01~V73)과 공격 24건(A01~A24)을 하나도 실행하지 않았다.** 앱이 없다.
- **Playwright MCP·Supabase MCP가 이 세션에 연결돼 있지 않다.** 공고 3.3절 4번은 두 MCP의 대화 화면을 보고서에 요구한다. 연결 여부를 확인하지 않았다.
- V22(브라우저 시계 조작)와 V58(대회 50개)은 시험 자체가 번거롭다. 실행하지 못하면 「미실행」으로 적는다.
- 공고 3.1.1항 규칙 준수의 **실제 20건이 무엇인지 모른다**(공개하지 않음). V01~V73은 2장 문장을 기준으로 만든 것이므로 채점 항목과 1:1이 아니다.
