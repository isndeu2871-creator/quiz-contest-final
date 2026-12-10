# CLAUDE.md — 기말 과제: 공정한 온라인 퀴즈 대회 웹 앱

## 0. 기준 문서 (작업 시작 전 반드시 읽을 것)

- `docs/기말_과제_공고_261204.md` ← **이 파일이 유일한 기준이다.** 모든 판단은 여기서 나온다.
- `docs/기말 과제 공고 261204.pdf` (같은 내용의 PDF)
- 공고를 저장소에 넣은 커밋: `01595a7`

**공고와 이 파일이 어긋나면 공고가 이긴다.** 이 파일은 공고의 요약일 뿐이다.
추측하지 말고 공고의 해당 절을 직접 열어 확인한 뒤 답하라.

## 1. 제출자

- `submitter` 표지에 표시할 값: `1972 임유주`
- 그 외의 어떤 곳(문항 내용, 계정, 캡처)에도 실제 사람의 이름·학번을 쓰지 않는다.

## 2. 절대 어기면 안 되는 것 (어기면 큰 감점)

1. **`data-testid` 이름을 공고 2.6절과 한 글자도 다르게 쓰지 않는다.**
   틀리면 채점 프로그램이 멈춰 그 뒤 항목이 전부 실패 처리된다.
2. **DB 테이블·열 이름을 공고 2.7.3항과 다르게 쓰지 않는다.** 모든 테이블은 `qz_`로 시작한다.
   목록에 없는 테이블·열은 추가해도 되지만, 목록에 있는 것의 이름은 그대로 둔다.
   `qz_profiles.role`은 다른 테이블로 옮기지 않는다.
3. **키를 코드나 깃허브에 절대 올리지 않는다.**
   Supabase secret 키, OpenRouter 키, DB 비밀번호는 `.env.local`에만 두고 `.gitignore`에 포함한다.
   커밋 기록에 한 번이라도 들어가면 총점 5점 감점이며 되돌릴 수 없다.
4. 구조를 공고 2.7.3항과 다르게 바꿨다면 `README.md`에 반드시 명시한다.

## 3. 아키텍처 (확정)

- Next.js (App Router) + Vercel 배포 + Supabase
- 접근 제한: **공고 7장 방식과 8장 방식을 함께 쓴다.**
  - RLS는 기본 전면 차단(anon/authenticated 역할의 직접 접근을 막는다)
  - 모든 읽기·쓰기는 서버 코드(Route Handler / Server Action)를 거친다
  - 서버가 역할·시각·소유권을 검사한 뒤 필요한 데이터만 골라 내려보낸다
  - 단, 외부인도 봐야 하는 것(대회 목록, 대회 화면, 순위표)은 서버가 공개 데이터만 선별해 내려보낸다
- 로그인: 깃허브 로그인 + 채점용 이메일·비밀번호 로그인 **둘 다** 둔다
- 시간 판정은 **전부 서버 시각** 기준. 브라우저 시각을 신뢰하지 않는다.

## 4. 데이터 모델 (공고 2.7.3항 — 이름 고정)

| 테이블 | 꼭 있어야 할 열 |
|---|---|
| `qz_profiles` | `user_id`, `display_name`, `role` (`setter` 또는 `player`) |
| `qz_contests` | `id`, `setter_id`, `title`, `starts_at`, `ends_at` |
| `qz_questions` | `id`, `contest_id`, `body`, `choices`, `correct_choice`, `approved` |
| `qz_attempts` | `id`, `contest_id`, `player_id`, `started_at`, `submitted_at`, `score` |
| `qz_responses` | `attempt_id`, `question_id`, `choice` |

- `choices`: 선택지 4개 배열
- `correct_choice`, `choice`: 섞기 **전** 순서의 번호 1~4
- 판단 기준·근거 문장·근거의 출처·대회 자료도 DB에 저장한다(테이블·열 이름은 자유)

## 5. 핵심 규칙 요약 (상세는 공고 2장)

- 역할은 한 번 정하면 못 바꾼다. 출제자는 자기 대회에 응시할 수 없다.
- 시작 시각이 지나면 출제자도 문항·정답·시각을 못 고친다(추가·삭제·승인·승인취소 포함).
- 승인 문항 5~20개일 때만 응시 시작 가능. 대회 길이 6분~24시간.
- 한 대회에 한 번만 응시. 새로고침·재진입은 **같은 응시 이어 풀기**(새 응시 아님).
- 응시 제한 시간 5분(서버 시각). 지난 뒤 제출 = 0점 + `result`에 「지각」.
  **제한 시간이 지나고 재진입해도 문항·선택지가 남아 있어 제출할 수 있어야 한다.**
- 문항 순서와 선택지 순서를 응시자마다 섞는다.
- 화면 이탈 횟수를 기록만 한다(막지 않음, 점수 무관). 출제자는 응시 목록에서, 응시자는 자기 화면에서 본다.
- 정답 공개 시각 = 종료 시각 + 제한 시간. 그 전엔 출제자 외 누구도 정답을 못 본다.
- 순위표: 제한 시간 안에 제출한 응시만. 이메일 금지. 동점 동순위 후 그만큼 건너뜀(1,1,3). 외부인도 볼 수 있다.
- 금지 동작은 단추를 숨기거나, 못 누르게 하거나, 누르면 `result`에 「막힘」.
  **표시만으로 끝내지 말고 서버·DB에서도 반드시 막는다.**

## 6. 화면 배치 (공고 2.6.1항 + 12/04 보완)

- 첫 화면: 로그인 칸, 대회 목록, `build-sha`, `submitter`
  - 대회 목록에 **시작 전·진행 중·끝난 대회를 전부** 보인다
  - 50개여도 한 화면에 전부. 쪽 나누기·「더 보기」·개수 제한 금지
- 대회 화면(`contest-link`로 이동): 문항 넣기 칸, 승인 단추, 응시 시작 단추
- 응시 화면: **문항 전체를 한 화면에.** 「다음」으로 넘기지 않는다.
  `answer-choice`는 그 문항의 `attempt-question` 요소 **안에** 둔다
- 초안 승인: 본문 글과 `question-approve`를 **같은 카드(또는 같은 행)** 안에.
  그 카드에 다른 초안 본문을 넣지 않는다. 본문은 **글자로** 보여야 한다(입력 칸 값만으로는 안 됨)

## 7. `data-testid` 전체 목록 (공고 2.6절 — 철자 그대로)

```
login-email, login-password, login-submit, login-github, logout,
contest-title, contest-starts, contest-ends, contest-save, contest-new,
question-body, question-choice-1, question-choice-2, question-choice-3, question-choice-4,
question-correct, question-save, source-text, source-save, ai-draft,
question-criterion, question-evidence, question-evidence-source, question-approve,
contest-link, start-attempt, attempt-question, answer-choice, leave-count,
submit-answers, result,
my-answers, my-score, my-answer-row, my-choice, correct-choice, my-answers-link,
leaderboard-row, rank, name, score, elapsed, leaderboard-link,
build-sha, submitter
```

- `result` 첫 낱말: 「제출」 / 「지각」 / 「막힘」 / 「실패」
- `rank`, `score`, `elapsed`에는 **숫자만** (「3점」, 「3/5」 금지)
- `question-approve`는 승인된 문항에는 두지 않는다
- `start-attempt`는 새 응시 시작 단추에만. 이어 풀기 단추에는 붙이지 않는다
- `build-sha` 값 = `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA` 앞 7자리

## 8. 보고해도 되는 것과 안 되는 것 — 가장 중요

이 과제는 **"클로드가 확인하지 않고 확인했다고 말하는 것"을 찾아내는 것**을 가장 크게 평가한다.
따라서 다음을 반드시 지켜라.

- **실제로 실행하지 않은 확인을 「확인했다」, 「통과했다」, 「막았다」고 말하지 않는다.**
- 확인했다고 말하려면 그 응답 안에 실제 도구 호출(명령 실행, Playwright MCP, Supabase MCP)의
  출력이 함께 있어야 한다. 없으면 "아직 확인하지 않았다"고 명시한다.
- 추측으로 코드가 규칙을 지킨다고 단정하지 않는다. 어떤 규칙을 **아직 구현하지 않았는지** 먼저 말한다.
- 사용자가 틀린 곳을 지적하면, **고치기 전에 먼저 현재 상태를 커밋**하라고 알린다.
  (공고 3.3절 5번: 고치기 전 판본이 커밋으로 남아야 증거로 인정된다)

## 9. 커밋 규칙

- 단계별 문서는 그 단계를 마칠 때마다 커밋한다:
  `docs/PRD.md` → `docs/DESIGN.md` → `docs/PLAN.md` → `docs/TEST-PLAN.md`
- 기능 하나가 동작하면 바로 커밋한다. 커밋을 합치거나 이력을 덮어쓰지 않는다.
- 틀린 것을 발견하면 **① 고치기 전 상태 커밋 → ② 증거 확보 → ③ 고친 뒤 커밋** 순서를 지킨다.
- 커밋 메시지는 한국어로 짧게. 예: `feat: 대회 개최 화면`, `fix: 제한 시간 서버 판정`

## 10. 저장소에 반드시 있어야 하는 것 (없으면 각 3점 감점)

- `docs/PRD.md`, `docs/DESIGN.md`, `docs/PLAN.md`, `docs/TEST-PLAN.md`
- `CLAUDE.md`(이 파일), `README.md`
- `.claude/commands/` 에 커스텀 명령어 1개 이상
- `.claude/agents/` 에 역할별 서브에이전트 파일
- `.claude/skills/` 에 스킬 파일
- `db/schema.sql` (마감 판의 테이블·제약·정책)
- `report/` 에 보고서 PDF

## 11. 마감 뒤 금지 (12/14 23:59 이후)

- 기본 브랜치 커밋·배포 금지, Supabase 구조 변경 금지, Vercel 설정 변경 금지, `final` 태그 이동 금지
- **앱 코드**란: 아래 문서를 뺀 모든 파일
  (`package.json`, 잠금 파일, 설정 파일, `db/schema.sql`, `public/`의 파일 포함)
- **문서**란: `*.md` 파일, 저장소 맨 위의 `docs/`, `report/`, `.claude/`, `tests/` 폴더,
  `*.test.*`와 `*.spec.*` 파일 (맨 위 폴더만 문서로 본다. `app/docs/page.tsx`는 앱 코드)
