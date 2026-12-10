# DESIGN — 공정한 온라인 퀴즈 대회 웹 앱 설계

- 기준 문서: `docs/기말_과제_공고_261204.md` (759줄 전문). 공고와 이 문서가 어긋나면 **공고가 이긴다**.
- 선행 문서: `docs/PRD.md` (FR-001~FR-110, 확정 D1~D5, 미결 Q1~Q6)
- 작성일: 2026-12-10
- 이 문서 작성 시점에 **앱 코드는 한 줄도 없다.** 아래는 전부 설계이며 구현·검증되지 않았다.

---

## 1. 기술 스택과 배치

| 층 | 선택 | 근거 |
|---|---|---|
| 프레임워크 | Next.js (App Router) | 공고 2.7.1항 |
| 배포 | Vercel (Production = 기본 브랜치 `main`) | 공고 2.7.1항, 4.1절 2번 |
| DB·인증 | Supabase (기존 강의 6·8장 프로젝트에 `qz_` 테이블 추가) | 공고 2.7.2항 「강의 6장이나 강의 8장에서 만든 프로젝트에 넣어도 됨」, 무료 요금제 활성 프로젝트 2개 제한 |
| 접근 제한 | 강의 7장 방식 + 8장 방식 **병행** | 공고 2.7.1항, `CLAUDE.md` §3 |
| 로그인 | 깃허브 OAuth + 이메일·비밀번호 | 공고 2.7.1항, 4.2절 1번 |
| AI | OpenRouter (서버에서만 호출) | 공고 2.5절, 2.7.1항 |

### 1.1 키 배치

| 값 | 두는 곳 | 브라우저 노출 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Vercel 환경 변수 + `.env.local` | 가능 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (옛 anon) | 같음 | 가능 (공고 4.1절 3번) |
| `SUPABASE_SECRET_KEY` (옛 service_role) | 서버 전용 환경 변수 | **금지** |
| `OPENROUTER_API_KEY` | 서버 전용 환경 변수 | **금지** |
| `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA` | Vercel이 자동 주입 | 가능 (공고 2.6.9항) |

`.env.local`은 `.gitignore`에 넣는다. 공고 3.2절 3번은 키가 커밋 기록에 한 번이라도 들어가면 총점 5점을 깎고 되돌릴 수 없다.

---

## 2. DB 설계

### 2.1 설계 원칙

1. 공고 2.7.3항 목록의 **테이블 이름과 열 이름은 글자 그대로** 쓴다 (공고 3.2절 5번).
2. 모든 테이블 이름은 `qz_`로 시작한다 (공고 2.7.2항).
3. 필요한 열은 더한다. `qz_profiles.role`은 옮기지 않는다 (공고 2.7.2항).
4. 2.7.3항 구조를 **바꾸지 않는다.** 열만 더하므로 `README.md`에 구조 변경을 적을 일이 없다 (공고 2.7.2항, 4.2절 2번).
5. 규칙은 **서버에서 막고 DB에서 또 막는다**. 공고 2.4절이 「규칙에서 금지한 요청은 서버나 DB가 막아야 함」이라 하고, 3.1.1항 허점 점검이 이를 본다.

### 2.2 `qz_profiles`

| 열 | 자료형 | 제약 | 공고 | 비고 |
|---|---|---|---|---|
| `user_id` | `uuid` | PK, `references auth.users(id) on delete cascade` | 2.7.3항 **필수** | 로그인한 사용자의 고유 번호 |
| `display_name` | `text` | `not null`, `check (btrim(display_name) <> '')` | 2.7.3항 **필수** | 순위표의 `name` 값 (공고 2.3절 4번) |
| `role` | `text` | `not null`, `check (role in ('setter','player'))` | 2.7.3항 **필수** | 옮기지 않음 |
| `created_at` | `timestamptz` | `not null default now()` | 추가 | |

**역할 불변 (공고 2.1절, FR-004).** `role`은 한 번 정하면 못 바꾼다. 트리거로 막는다.

```sql
create or replace function qz_profiles_immutable() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role then
    raise exception 'role is immutable (공고 2.1절)';
  end if;
  return new;
end $$;
```

### 2.3 `qz_contests`

| 열 | 자료형 | 제약 | 공고 | 비고 |
|---|---|---|---|---|
| `id` | `uuid` | PK `default gen_random_uuid()` | 2.7.3항 **필수** | |
| `setter_id` | `uuid` | `not null references qz_profiles(user_id)` | 2.7.3항 **필수** | 소유자 |
| `title` | `text` | `not null`, 공백만 금지 | 2.7.3항 **필수** | |
| `starts_at` | `timestamptz` | `not null` | 2.7.3항 **필수** | |
| `ends_at` | `timestamptz` | `not null` | 2.7.3항 **필수** | |
| `source_text` | `text` | — | 추가 | **대회의 자료** (공고 2.5절 4번, 2.6.4항 `source-text`) |
| `source_saved_at` | `timestamptz` | — | 추가 | 자료 저장 시각 |
| `created_at` | `timestamptz` | `not null default now()` | 추가 | |

**대회 길이 제약 (공고 2.2절 3번, FR-014, D2).**

```sql
constraint qz_contests_length_chk check (
  ends_at - starts_at >= interval '6 minutes' and
  ends_at - starts_at <= interval '24 hours'
)
```

과거 시작 시각은 **거부하지 않는다** (PRD 8장 D4). 공고 2장에 과거 시작 시각을 금지하는 규칙이 없다.

### 2.4 `qz_questions`

| 열 | 자료형 | 제약 | 공고 | 비고 |
|---|---|---|---|---|
| `id` | `uuid` | PK `default gen_random_uuid()` | 2.7.3항 **필수** | |
| `contest_id` | `uuid` | `not null references qz_contests(id) on delete cascade` | 2.7.3항 **필수** | |
| `body` | `text` | `not null`, 공백만 금지 | 2.7.3항 **필수** | 초안 카드에 **글자로** 보임 (공고 2.6.10항) |
| `choices` | `jsonb` | `not null`, `check (jsonb_array_length(choices) = 4)` | 2.7.3항 **필수** | 선택지 4개 배열 |
| `correct_choice` | `int` | `not null check (correct_choice between 1 and 4)` | 2.7.3항 **필수** | **섞기 전** 번호 |
| `approved` | `boolean` | `not null default false` | 2.7.3항 **필수** | 저장하면 초안(`false`) |
| `criterion` | `text` | — | 추가 | **판단 기준** (`question-criterion`) |
| `evidence` | `text` | — | 추가 | **근거 문장** (`question-evidence`) |
| `evidence_source` | `text` | — | 추가 | **근거의 출처** (`question-evidence-source`) |
| `origin` | `text` | `not null default 'manual' check (origin in ('manual','ai'))` | 추가 | 손/AI 구분 (공고 2.5절 3번 「손으로 넣은 것이든 AI가 만든 것이든」) |
| `created_at` | `timestamptz` | `not null default now()` | 추가 | |
| `approved_at` | `timestamptz` | — | 추가 | |

### 2.5 `qz_attempts`

| 열 | 자료형 | 제약 | 공고 | 비고 |
|---|---|---|---|---|
| `id` | `uuid` | PK `default gen_random_uuid()` | 2.7.3항 **필수** | |
| `contest_id` | `uuid` | `not null references qz_contests(id)` | 2.7.3항 **필수** | |
| `player_id` | `uuid` | `not null references qz_profiles(user_id)` | 2.7.3항 **필수** | |
| `started_at` | `timestamptz` | `not null default now()` | 2.7.3항 **필수** | 서버 시각 |
| `submitted_at` | `timestamptz` | — | 2.7.3항 **필수** | `null` = 미제출 |
| `score` | `int` | — | 2.7.3항 **필수** | 지각이면 0 |
| `leave_count` | `int` | `not null default 0 check (leave_count >= 0)` | 추가 | 화면 이탈 횟수 (`leave-count`) |
| `question_order` | `uuid[]` | `not null` | 추가 | 섞은 **문항 순서** (Q1 결정) |
| `choice_order` | `jsonb` | `not null` | 추가 | 문항별 섞은 **선택지 순서** `{"<question_id>":[3,1,4,2]}` |
| `created_at` | `timestamptz` | `not null default now()` | 추가 | |

**한 대회 한 번만 응시 (공고 2.2절 4번, FR-018·FR-019).** DB 차원에서 막는다.

```sql
constraint qz_attempts_once unique (contest_id, player_id)
```

`start-attempt`를 두 번 눌러도, API를 직접 호출해도 이 제약이 거부한다. 서버에서도 먼저 검사한다.

**소요 시간과 지각 (공고 2.2절 5번·6번, FR-023·FR-030).** 생성 열로 둬서 계산이 한 곳에만 있게 한다.

```sql
elapsed_sec int generated always as (
  case when submitted_at is null then null
       else floor(extract(epoch from (submitted_at - started_at)))::int end
) stored,
is_late boolean generated always as (
  case when submitted_at is null then null
       else (submitted_at - started_at) > interval '300 seconds' end
) stored
```

`elapsed_sec`가 순위표의 `elapsed` 값이고, 동순위 판정도 이 **정수**로 한다 (공고 2.3절 4번 「초 단위가 모두 같으면」).

### 2.6 `qz_responses`

| 열 | 자료형 | 제약 | 공고 | 비고 |
|---|---|---|---|---|
| `attempt_id` | `uuid` | `not null references qz_attempts(id) on delete cascade` | 2.7.3항 **필수** | |
| `question_id` | `uuid` | `not null references qz_questions(id)` | 2.7.3항 **필수** | |
| `choice` | `int` | `not null check (choice between 1 and 4)` | 2.7.3항 **필수** | **섞기 전** 번호 |
| PK | — | `primary key (attempt_id, question_id)` | 추가 | 문항당 1행 |

### 2.7 판단 기준·근거 문장·근거의 출처·대회 자료를 어디에 저장하는가

공고 2.5절 4번이 **DB에 저장해야 한다**고 하고, 테이블·열은 스스로 정하라고 했다(2.7.2항). 결정은 다음과 같다.

| 항목 | 저장 위치 | 까닭 |
|---|---|---|
| 판단 기준 | `qz_questions.criterion` | 문항마다 다르다. 최상급 표현이 든 문항만 필요하다 (공고 2.5절 3번) |
| 근거 문장 | `qz_questions.evidence` | 문항마다 다르다. 자료에서 그대로 따온 문장이다 |
| 근거의 출처 | `qz_questions.evidence_source` | 문항마다 다르다 |
| 대회의 자료 | `qz_contests.source_text` | 공고 2.6.4항이 `source-text`를 「**대회의** 자료」라 부른다. 문항이 아니라 대회 단위다 |

**자료를 별도 테이블로 빼지 않는 까닭.** 대회:자료가 1:1이고 이력을 요구하는 조항이 없다. 열로 두면 승인 검증 트리거가 조인 없이 자료를 읽을 수 있다. `source-save`를 여러 번 누르면 **마지막 값으로 덮어쓴다** (공고가 누적을 요구하지 않는다).

### 2.8 ER 다이어그램

```mermaid
erDiagram
    auth_users ||--|| qz_profiles : "1:1"
    qz_profiles ||--o{ qz_contests : "setter_id (setter가 개최)"
    qz_profiles ||--o{ qz_attempts : "player_id (player가 응시)"
    qz_contests ||--o{ qz_questions : "contest_id"
    qz_contests ||--o{ qz_attempts : "contest_id"
    qz_attempts ||--o{ qz_responses : "attempt_id"
    qz_questions ||--o{ qz_responses : "question_id"

    auth_users {
        uuid id PK
        text email
    }
    qz_profiles {
        uuid user_id PK "auth.users.id 참조"
        text display_name
        text role "setter 또는 player"
        timestamptz created_at
    }
    qz_contests {
        uuid id PK
        uuid setter_id FK
        text title
        timestamptz starts_at
        timestamptz ends_at
        text source_text "대회의 자료"
        timestamptz source_saved_at
        timestamptz created_at
    }
    qz_questions {
        uuid id PK
        uuid contest_id FK
        text body
        jsonb choices "선택지 4개"
        int correct_choice "섞기 전 1~4"
        boolean approved
        text criterion "판단 기준"
        text evidence "근거 문장"
        text evidence_source "근거의 출처"
        text origin "manual 또는 ai"
        timestamptz created_at
        timestamptz approved_at
    }
    qz_attempts {
        uuid id PK
        uuid contest_id FK
        uuid player_id FK
        timestamptz started_at
        timestamptz submitted_at
        int score
        int leave_count
        uuid_array question_order "섞은 문항 순서"
        jsonb choice_order "문항별 선택지 순서"
        int elapsed_sec "생성 열, 초 버림"
        boolean is_late "생성 열, 300초 초과"
    }
    qz_responses {
        uuid attempt_id PK "qz_attempts.id 참조"
        uuid question_id PK "qz_questions.id 참조"
        int choice "섞기 전 1~4"
    }
```

### 2.9 DB가 직접 막는 규칙 (트리거)

화면이나 서버를 우회한 요청도 막기 위해 DB에 트리거를 둔다. 공고 2.4절 「규칙에서 금지한 요청은 서버나 DB가 막아야 함」.

| 트리거 | 막는 것 | 공고 | FR |
|---|---|---|---|
| `qz_profiles_immutable` | `role` 변경 | 2.1절, 2.3절 5번 | FR-004, FR-054 |
| `qz_contests_freeze` | `starts_at <= now()`인 대회의 `title`·`starts_at`·`ends_at` 변경 | 2.2절 3번 | FR-017 |
| `qz_questions_freeze` | `starts_at <= now()`인 대회의 문항 INSERT·UPDATE·DELETE (승인·승인 취소 포함) | 2.2절 3번 | FR-017 |
| `qz_questions_approve_guard` | 승인 조건 4가지를 어긴 `approved = true` | 2.5절 3번 | FR-060~FR-064 |
| `qz_responses_lock` | `submitted_at`이 있는 응시의 응답 INSERT·UPDATE·DELETE | 2.2절 4번, 2.3절 5번 | FR-020, FR-053 |
| `qz_attempts_lock` | 제출 뒤 `score`·`started_at`·`submitted_at` 변경 | 2.3절 5번 | FR-052, FR-054 |

**승인 조건 트리거의 검사 내용 (공고 2.5절 3번).**

```
1. 대회가 아직 시작하지 않았는가            → now() < contests.starts_at            (D5)
2. 근거 문장이 비어 있지 않은가
3. 근거 문장이 대회 자료 안에 있는가        → 공백 정규화 뒤 부분 문자열 (Q2)
4. 근거의 출처가 비어 있지 않은가
5. 선택지 4개가 서로 다른가
6. 본문에 최상급 표현이 있으면 판단 기준이 채워져 있는가
   최상급 표현: 가장, 최초, 최고, 제일, 최대, 최소        (Q3: 본문만 검사)
```

하나라도 어기면 예외를 던지고, 서버는 그것을 `result`의 「막힘」으로 바꿔 보여 준다 (공고 2.4절).

### 2.10 인덱스

| 인덱스 | 까닭 |
|---|---|
| `qz_contests (starts_at)` | 첫 화면 대회 목록 정렬 |
| `qz_questions (contest_id, approved)` | 승인 문항 수 집계 (공고 2.2절 3번 5~20개) |
| `qz_attempts (contest_id)` | 응시 목록, 순위표 |
| `qz_attempts (contest_id, player_id)` | `unique` 제약이 겸함 |
| `qz_responses (attempt_id)` | 채점, 내 답안 |

---

## 3. 접근 제한 설계

### 3.1 2계층

공고 2.7.1항이 허용한 두 방식을 **함께** 쓴다.

```
브라우저
   │  publishable 키만 가짐. 테이블에 직접 닿지 못한다
   ▼
Next.js 서버 (Server Action / Route Handler)      ← 강의 7장 방식
   │  ① 로그인 ② 역할 ③ 소유권 ④ 서버 시각 검사
   │  통과한 뒤 필요한 열만 골라 내려보낸다
   │  secret 키 사용
   ▼
Supabase Postgres                                  ← 강의 8장 방식
      RLS 전면 차단 + 제약 + 트리거
```

### 3.2 RLS는 「정책 없는 전면 차단」

```sql
alter table qz_profiles  enable row level security;
alter table qz_contests  enable row level security;
alter table qz_questions enable row level security;
alter table qz_attempts  enable row level security;
alter table qz_responses enable row level security;

-- 정책을 하나도 만들지 않는다 → anon·authenticated는 모든 행이 보이지 않고 쓸 수도 없다
revoke all on qz_profiles, qz_contests, qz_questions, qz_attempts, qz_responses
  from anon, authenticated;
```

**까닭.** 외부인도 대회 목록·대회 화면·순위표를 봐야 하지만(공고 2.1절), 그것을 RLS의 `select` 정책으로 열면 **정답이 든 `qz_questions` 행 전체**가 노출될 위험이 생긴다. 공개 데이터는 서버가 열을 골라 내려보내는 쪽이 안전하다. 공고 3.1.1항 허점 점검의 예시가 바로 「로그인하지 않은 사람이 정답 공개 시각 전에 정답을 읽으려 하면 막는가」다.

secret 키를 쓰는 서버 클라이언트는 RLS를 우회한다. 그래서 **서버 코드의 검사가 유일한 관문**이 되고, 아래 3.3절의 표가 그 관문 목록이다.

### 3.3 규칙별 서버 검사 위치

모든 쓰기는 Server Action, 모든 공개 읽기는 서버 컴포넌트 또는 Route Handler를 거친다. `시각` 열의 「DB」는 판정을 SQL 안의 `now()`로 한다는 뜻이다 (6장).

| # | 규칙 (공고) | 검사하는 곳 | 검사 내용 |
|---|---|---|---|
| 1 | 출제자만 대회 개최 (2.2절 1번) | `createContest` | `profile.role = 'setter'` |
| 2 | 대회 길이 6분~24시간 (2.2절 3번) | `createContest` + DB `check` | 범위 밖이면 「막힘」 |
| 3 | 시각 칸을 한국 시각으로 (2.6.10항) | `createContest` | 오프셋 없는 값에 `+09:00`을 붙여 해석 (6.2절) |
| 4 | 자기 대회만 문항 등록·수정 (2.2절 1번) | `saveSource`, `saveQuestion`, `approveQuestion`, `generateAiDraft` | `contest.setter_id = session.user.id` |
| 5 | 시작 뒤 전면 동결 (2.2절 3번) | 같은 함수들 + DB 트리거 | `now() < contest.starts_at` (D5) |
| 6 | 승인 조건 4가지 (2.5절 3번) | `approveQuestion` + DB 트리거 | 2.9절의 6가지 검사 |
| 7 | 승인 문항만 사용 (2.2절 2번) | `startAttempt` | `question_order`를 `approved = true`에서만 만든다 |
| 8 | 승인 문항 5~20개 (2.2절 3번) | `startAttempt` | `count(approved) between 5 and 20` |
| 9 | 시작~종료 사이에만 응시 시작 (2.2절 3번) | `startAttempt` | `contest.starts_at <= now() <= contest.ends_at` |
| 10 | 출제자는 자기 대회 응시 금지 (2.1절) | `startAttempt` | `contest.setter_id <> session.user.id` |
| 11 | 응시자만 응시 (2.1절) | `startAttempt` | `profile.role = 'player'` |
| 12 | 한 대회 한 번만 (2.2절 4번) | `startAttempt` + DB `unique` | 기존 응시가 있으면 「막힘」 |
| 13 | 재진입은 이어 풀기 (2.2절 4번) | 응시 화면 서버 컴포넌트 | 기존 응시를 그대로 읽어 같은 `question_order`로 렌더 |
| 14 | 제한 시간 5분 (2.2절 5번) | `submitAnswers` | `now() - started_at > 300s` → 지각 |
| 15 | 지각은 0점 + 「지각」 (2.2절 5번) | `submitAnswers` | `score = 0`, `result` 첫 낱말 「지각」 |
| 16 | 만료 뒤에도 제출 가능 (2.2절 5번, 12/04) | 응시 화면 + `submitAnswers` | 만료를 이유로 화면을 잠그거나 제출을 거부하지 않는다 |
| 17 | 제출 뒤 수정 금지 (2.2절 4번, 2.3절 5번) | `submitAnswers` + DB 트리거 | `submitted_at is not null`이면 「막힘」 |
| 18 | 점수·역할 변경 금지 (2.3절 5번) | 변경 경로를 **만들지 않는다** + DB 트리거 | 서버에 해당 액션이 없다 |
| 19 | 정답 공개 시각 전 정답 차단 (2.3절 1번) | 모든 읽기 경로 | `now() < ends_at + 300s`이면 `correct_choice`를 **쿼리에서 제외** |
| 20 | 공개 시각 뒤에도 외부인은 정답 금지 (2.1절, D1) | 내 답안 서버 컴포넌트 | 로그인 + 그 응시의 소유자만 `correct_choice`를 받는다 |
| 21 | 자기 답안만 (2.3절 3번) | 내 답안 서버 컴포넌트 | `attempt.player_id = session.user.id` |
| 22 | 순위표는 제한 시간 내 제출만 (2.3절 4번) | 순위표 쿼리 | `submitted_at is not null and is_late = false` |
| 23 | 순위표에 이메일 금지 (2.3절 4번) | 순위표 쿼리 | `display_name`만 select. `auth.users`를 조인하지 않는다 |
| 24 | 외부인도 순위표 (2.3절 4번) | 순위표 서버 컴포넌트 | 로그인을 요구하지 않는다 |
| 25 | 이탈 횟수 기록만 (2.2절 8번) | `recordLeave` | `leave_count` 증가만. 점수에 쓰지 않는다 |
| 26 | 이탈 횟수는 출제자만 목록으로 (2.2절 8번) | 응시 목록 서버 컴포넌트 | `contest.setter_id = session.user.id` |
| 27 | AI 키 비노출 (2.7.1항) | `generateAiDraft` | 서버에서만 OpenRouter 호출 |

### 3.4 공개 읽기 경로가 내려보내는 열

| 경로 | 내려보내는 열 | 숨기는 것 |
|---|---|---|
| 첫 화면 대회 목록 | `id`, `title`, `starts_at`, `ends_at`, 상태 | 자료, 문항, 정답 |
| 대회 화면 (외부인) | 위와 같음 + 순위표 링크 | 문항, 정답, 응시 목록, 자료 |
| 순위표 | `rank`, `display_name`, `score`, `elapsed_sec` | 이메일, `player_id`, 답안 |
| 응시 화면 | 섞인 `body`, 섞인 `choices` | `correct_choice`, 남의 응시 |
| 내 답안 (공개 전) | `my_score`, 문항별 내 선택 | `correct_choice`, 정오 표시 |
| 내 답안 (공개 뒤) | 위 + `correct_choice` | 남의 답안 |
| 응시 목록 (출제자) | `display_name`, `leave_count`, 제출 여부, `score` | 이메일 |

---

## 4. 화면 구조와 라우팅

### 4.1 라우트

| 라우트 | 화면 | 접근 | PRD |
|---|---|---|---|
| `/` | 첫 화면 — 로그인 칸, 대회 목록, `build-sha`, `submitter` | 누구나 | S1 |
| `/role` | 역할 선택 (1회) | `role`이 없는 로그인 사용자 | S2 |
| `/contests/new` | 대회 개최 | `setter` | S3 |
| `/contests/[id]` | 대회 화면 | 누구나 (보이는 내용은 역할별) | S4 |
| `/contests/[id]/attempt` | 응시 화면 | 그 응시의 `player` | S5 |
| `/contests/[id]/attempts` | 응시 목록 | 그 대회의 `setter` | S6 |
| `/contests/[id]/my-answers` | 내 답안 | 그 응시의 `player` | S7 |
| `/contests/[id]/leaderboard` | 순위표 | **누구나 (외부인 포함)** | S8 |
| `/auth/callback` | 깃허브 OAuth 복귀 | — | 공고 2.6.2항 |

로그인 칸은 첫 화면에 둔다. 공고 2.6.1항이 「첫 화면이나 `/login` 화면」을 허용하므로 `/login`은 만들지 않는다.

### 4.2 Server Action 목록

| 함수 | 하는 일 | 쓰는 표지 |
|---|---|---|
| `signInWithPassword` | 이메일·비밀번호 로그인 | `login-email`, `login-password`, `login-submit` |
| `signInWithGithub` | 깃허브 OAuth 시작 | `login-github` |
| `signOut` | 로그아웃 | `logout` |
| `chooseRole` | 역할 1회 결정 | — |
| `createContest` | 대회 개최 | `contest-title`, `contest-starts`, `contest-ends`, `contest-save` |
| `saveSource` | 대회 자료 저장 | `source-text`, `source-save` |
| `generateAiDraft` | AI 초안 생성 (실패 시 「실패」) | `ai-draft`, `result` |
| `saveQuestion` | 문항 저장 → 초안 | `question-body`, `question-choice-1`~`4`, `question-correct`, `question-criterion`, `question-evidence`, `question-evidence-source`, `question-save` |
| `approveQuestion` | 초안 승인 (조건 6가지 검사) | `question-approve`, `result` |
| `unapproveQuestion` | 승인 취소 | `question-unapprove` (공고 2.6.5항 「다른 표지」) |
| `startAttempt` | 새 응시 시작 + 섞기 저장 | `start-attempt`, `result` |
| `recordLeave` | 이탈 횟수 +1 | — |
| `submitAnswers` | 채점 + 제출/지각 판정 | `submit-answers`, `result` |

**이어 풀기 단추에는 표지를 붙이지 않는다.** 공고 2.6.6항이 `start-attempt`를 붙이지 말라고만 하고 다른 표지를 요구하지 않는다. 표지를 더하면 2.6.11항 점검 코드의 ②(「공고에 없는 이름」)에 걸려 혼동만 생긴다.

### 4.3 대회 화면이 역할별로 보여 주는 것

| | 외부인 | `player` | `setter` (소유자) | `setter` (타인 대회) |
|---|---|---|---|---|
| 대회 이름·시작·종료 시각 | ○ | ○ | ○ | ○ |
| `leaderboard-link` | ○ | ○ | ○ | ○ |
| 문항 넣기 칸·`question-save` | ✗ | ✗ | ○ (시작 전) | ✗ |
| `source-text`·`source-save`·`ai-draft` | ✗ | ✗ | ○ (시작 전) | ✗ |
| 초안 카드·`question-approve` | ✗ | ✗ | ○ (시작 전) | ✗ |
| `start-attempt` | ✗ | ○ (조건 충족 시) | ✗ (공고 2.1절) | ✗ |
| 이어 풀기 단추 | ✗ | ○ (미제출 응시 있을 때) | ✗ | ✗ |
| `my-answers-link` | ✗ | ○ (제출 뒤) | ✗ | ✗ |
| 「응시 목록」 링크 | ✗ | ✗ | ○ | ✗ |

숨기는 방식은 공고 2.4절의 3가지 가운데 「단추를 숨김」을 기본으로 쓰고, 금지 요청이 서버에 도달하면 `result`에 「막힘」을 보인다.

### 4.4 응시 화면 구조 (공고 2.6.6항, 12/04 보완)

```html
<!-- 문항 전체를 1개 화면에. 「다음」 단추 없음 -->
<div data-testid="attempt-question">      <!-- 섞인 순서 1번째 문항 -->
  <p>본문</p>
  <label><input type="radio" data-testid="answer-choice" value="3"> 선택지</label>
  <label><input type="radio" data-testid="answer-choice" value="1"> 선택지</label>
  <label><input type="radio" data-testid="answer-choice" value="4"> 선택지</label>
  <label><input type="radio" data-testid="answer-choice" value="2"> 선택지</label>
</div>
<!-- … 승인 문항 수만큼 반복 … -->
<p>응시 화면을 2번 벗어났습니다. 이 횟수는 출제자에게 보입니다.</p>  <!-- 표지 없음 (D3) -->
<button data-testid="submit-answers">답안 제출</button>
<p data-testid="result">…</p>
```

`value`는 **섞기 전 번호**다. 섞은 것은 보이는 순서뿐이다 (공고 2.7.3항).

### 4.5 초안 카드 구조 (공고 2.6.10항, 12/04 보완)

```html
<article>                                  <!-- 초안 1개 = 카드 1개 -->
  <p>문항 본문이 글자로 보임</p>            <!-- 입력 칸 값이 아니라 글자 -->
  <ul><li>선택지 1</li>…</ul>
  <button data-testid="question-approve">승인</button>
</article>
```

한 카드에 다른 초안의 본문을 두지 않는다. 승인된 문항 카드에는 `question-approve`를 두지 않고 `question-unapprove`만 둔다 (공고 2.6.5항).

---

## 5. 핵심 알고리즘

### 5.1 섞기 (공고 2.2절 7번, FR-031·FR-032, Q1)

`startAttempt`에서 한 번만 섞고 **저장**한다. 재진입 시 저장한 순서를 그대로 쓴다.

```
1. approved = true 인 문항 id 목록을 읽는다            (5~20개)
2. question_order = shuffle(ids)                       → qz_attempts.question_order
3. 각 문항마다 choice_order[qid] = shuffle([1,2,3,4])  → qz_attempts.choice_order
4. 렌더: question_order 순서로 문항을 놓고,
         각 문항의 선택지를 choice_order[qid] 순서로 놓는다
         <input value> 에는 섞기 전 번호를 넣는다
5. 제출: 받은 value(섞기 전 번호)를 그대로 qz_responses.choice 에 넣는다
```

재진입할 때 다시 섞으면 이미 고른 답의 자리가 바뀌어 「같은 응시를 이어 푼다」(공고 2.2절 4번)는 요구와 어긋난다. 그래서 저장한다.

### 5.2 채점과 제출 판정 (공고 2.2절 5번·6번)

```
server_now ← select now()                               (6장)
elapsed    ← server_now - attempt.started_at

if attempt.submitted_at is not null:
    result ← 「막힘: 이미 냈음」                          (공고 2.2절 4번)
    종료

submitted_at ← server_now
if elapsed > 300초:
    score  ← 0
    result ← 「지각: 제한 시간이 지났습니다」              (공고 2.2절 5번)
else:
    score  ← 고른 답 중 choice = correct_choice 인 개수
    result ← 「제출: N점」                                (공고 3.1.1항 ③)
```

제한 시간이 지났다는 이유로 제출을 **거부하지 않는다** (공고 2.2절 5번, 12/04 보완). 고르지 않은 문항은 오답으로 센다.

### 5.3 순위 계산 (공고 2.3절 4번, FR-049·FR-050)

```sql
select
  rank() over (order by a.score desc, a.elapsed_sec asc) as rank,
  p.display_name as name,
  a.score,
  a.elapsed_sec as elapsed
from qz_attempts a
join qz_profiles p on p.user_id = a.player_id
where a.contest_id = $1
  and a.submitted_at is not null
  and a.is_late = false
order by a.score desc, a.elapsed_sec asc;
```

`rank()`는 동점 뒤 인원만큼 건너뛴다 → `1, 1, 3` (공고 2.3절 4번). `dense_rank()`는 `1, 1, 2`가 되므로 **쓰지 않는다**. 이메일은 조인하지 않는다.

`rank`·`score`·`elapsed`는 화면에 **숫자만** 쓴다. 단위는 표지 밖의 다른 요소에 적는다 (공고 2.6.8항).

### 5.4 승인 검증 (공고 2.5절 3번)

```
normalize(s) = 연속 공백·줄바꿈을 공백 1개로 바꾸고 양끝 공백 제거     (Q2)

승인 가능 조건:
  now() < contest.starts_at                                        (D5)
  btrim(evidence) <> ''
  normalize(contest.source_text) contains normalize(evidence)
  btrim(evidence_source) <> ''
  choices 4개가 서로 다름 (정규화 뒤 비교)
  body 에 최상급 표현이 있으면 btrim(criterion) <> ''               (Q3: 본문만)
      최상급 표현 = 가장 | 최초 | 최고 | 제일 | 최대 | 최소
```

승인 문항 수에 상한을 두지 않는다. 공고 2.2절 3번은 5~20개를 **응시 시작 조건**으로만 정하고 승인 자체를 금지하지 않는다 (D4와 같은 원칙: 공고가 금지하지 않은 것을 막지 않는다).

### 5.5 AI 초안 실패 처리 (공고 2.5절 2번, 2.6.4항, 3.1.1항 ⑧)

```
try:
    OpenRouter 호출 (서버에서만, 타임아웃 20초)
    응답을 파싱해 초안 1개 이상을 qz_questions 에 origin='ai', approved=false 로 저장
    result ← 「제출: 초안 N개를 만들었습니다」
except (네트워크 실패, 키 오류, 파싱 실패, 타임아웃):
    result ← 「실패: AI 초안을 만들지 못했습니다. 아래 문항 넣기 칸으로 직접 등록하세요.」
    손으로 넣는 칸으로 초점을 옮긴다
```

AI가 만든 초안도 손으로 넣은 초안과 **같은 승인 검증**을 받는다 (공고 2.5절 3번 「손으로 넣은 것이든 AI가 만든 것이든」).

---

## 6. 시간 판정 — 전부 서버 시각으로

### 6.1 단일 기준은 DB의 `now()`

공고 2.2절 5번은 「시간은 서버 시각을 기준으로 함」이라고만 한다. 「서버」가 둘 있을 수 있어서(Vercel의 Node 런타임, Postgres) **Postgres의 `now()` 하나로 통일**한다.

| 까닭 | 설명 |
|---|---|
| 드리프트 제거 | Vercel 인스턴스가 여러 개여도 `now()`는 DB 하나에서 나온다 |
| 원자성 | `started_at`, `submitted_at`을 쓰는 같은 트랜잭션에서 비교할 수 있다 |
| 트리거와 일치 | DB 트리거의 동결 판정(2.9절)과 서버 판정이 같은 시계를 쓴다 |

구현 규칙:

1. 시간 비교는 되도록 SQL 안에서 한다 (`where now() between starts_at and ends_at`).
2. SQL 밖에서 필요하면 `select now() as server_now`로 받아 그 값만 쓴다.
3. **`new Date()`나 `Date.now()`로 규칙을 판정하지 않는다.**
4. 브라우저 시각은 어디에서도 신뢰하지 않는다.

### 6.2 시각 칸의 한국 시각 해석 (공고 2.6.10항)

채점 프로그램이 넣는 값은 둘 중 하나다.

| 칸 종류 | 들어오는 값 | 오프셋 |
|---|---|---|
| `datetime-local` | `2026-12-15T09:00` | **없음** |
| 글 칸 | `2026-12-15T09:00:00+09:00` | 있음 |

이 앱은 `datetime-local`을 쓴다. 오프셋이 없는 값을 그대로 파싱하면 **Vercel이 UTC로 돌기 때문에 9시간 틀어진다.** 그래서 서버에서 오프셋을 명시한다.

```ts
const HAS_OFFSET = /(?:Z|[+-]\d{2}:\d{2})$/;

/** 'YYYY-MM-DDTHH:mm' 또는 'YYYY-MM-DDTHH:mm:ss' 를 KST로 해석해 ISO 문자열로 바꾼다 */
function kstToInstant(raw: string): string {
  const v = raw.trim();
  if (HAS_OFFSET.test(v)) return v;          // 글 칸 형식: 이미 +09:00
  const withSec = /T\d{2}:\d{2}$/.test(v) ? `${v}:00` : v;
  return `${withSec}+09:00`;                 // datetime-local: KST를 명시
}
```

결과를 `timestamptz` 열에 넣는다. Postgres가 UTC로 정규화해 저장하므로 이후 비교는 모두 절대 시각 기준이 된다.

화면에 시각을 다시 보일 때는 `Asia/Seoul`로 서식한다.

### 6.3 시각이 걸리는 지점 정리

| 판정 | 식 | 공고 |
|---|---|---|
| 대회 상태 | `now() < starts_at` 시작 전 / `starts_at <= now() <= ends_at` 진행 중 / `now() > ends_at` 끝남 | 2.6.1항 |
| 응시 시작 가능 | `starts_at <= now() <= ends_at` | 2.2절 3번 |
| 문항·시각 동결 | `now() >= starts_at` | 2.2절 3번, D5 |
| 지각 판정 | `now() - started_at > interval '300 seconds'` | 2.2절 5번 |
| 정답 공개 | `now() >= ends_at + interval '300 seconds'` | 2.3절 1번 |

### 6.4 남은 시간 표시

응시 화면에 남은 시간을 보일 때는 서버가 보낸 `server_now`와 `started_at`의 차이로 브라우저에서 **표시만** 한다. 0이 되어도 화면을 잠그지 않고 제출 단추도 그대로 둔다 (공고 2.2절 5번, 12/04 보완). 제출 가능 여부는 서버만 판정한다.

---

## 7. 설계에 반영한 결정과 남은 미결

### 7.1 반영한 확정 (PRD 8.0절)

| | 내용 | 반영한 곳 |
|---|---|---|
| D1 | 외부인은 공개 시각 뒤에도 정답 못 봄 | 3.3절 20번, 3.4절 |
| D2 | 대회 길이 범위 밖은 막음 | 2.3절 `check`, 3.3절 2번 |
| D3 | `leave-count`는 출제자 응시 목록에만 | 4.4절, 4.3절 |
| D4 | 과거 시작 시각 거부 안 함 | 2.3절 |
| D5 | 동결 조건은 `now() >= starts_at` | 2.9절, 6.3절 |

### 7.2 설계 단계에서 정한 미결 (PRD 8.1절)

| | 미결 | 이 설계의 결정 |
|---|---|---|
| Q1 | 섞은 순서 영속화 | **저장한다.** `qz_attempts.question_order`, `choice_order` (5.1절) |
| Q2 | 근거 문장 일치 판정 | **공백 정규화 뒤 부분 문자열** (5.4절) |
| Q3 | 최상급 표현 검사 범위 | **본문만** (5.4절) |
| Q4 | 외부인의 대회 화면 범위 | 대회 정보 + `leaderboard-link`만 (4.3절) |
| Q5 | `result` 개수 | **화면마다 1개**, 최근 메시지로 덮어쓴다 (4.2절) |
| Q6 | 이탈 집계 기준 | `visibilitychange`에서 `hidden`이 될 때만 +1 (`blur`는 쓰지 않는다) |

Q1~Q6은 공고에 근거가 없는 **결정**이다. `docs/TEST-PLAN.md`에서 각각을 시험 항목으로 둬서, 틀렸을 때 드러나게 한다.

### 7.3 이 설계로 아직 확인하지 않은 것

- 채점 프로그램이 실제로 이 화면 배치에서 표지를 찾는지 **확인하지 않았다.** 앱이 없다.
- `rank()`가 `1, 1, 3`을 내는지 **실제로 실행해 보지 않았다.** 설계상 그렇다는 것이다.
- Supabase에 테이블·트리거를 **아직 만들지 않았다.** `db/schema.sql`은 구현 뒤에 내보낸다 (공고 2.7.2항).
- `kstToInstant`가 Vercel에서 의도대로 도는지 **확인하지 않았다.**

위 네 가지는 `docs/TEST-PLAN.md`의 시험 항목이 된다.
