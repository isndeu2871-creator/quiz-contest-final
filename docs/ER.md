# ER 다이어그램과 DB 설계 설명

공고 3.3절 6번: 「DB 설계(테이블, 열, 테이블 사이의 관계)를 ER 다이어그램 등을 통하여
보고서에서 설명해야 함」

- 그림 파일: [`report/er-diagram.svg`](../report/er-diagram.svg) (보고서에 붙일 판)
- 정의 원본: [`db/schema.sql`](../db/schema.sql)
- 이 글의 내용은 **배포 중인 Supabase 프로젝트(`esjcxvlnqgidgvpufadg`)를 직접 조회해**
  확인한 값이다. 조회한 날: 2026-12-11.

---

## 1. 한눈에 보기

```mermaid
erDiagram
    auth_users   ||--|| qz_profiles  : "user_id (on delete cascade)"
    qz_profiles  ||--o{ qz_contests  : "setter_id — 대회를 연다"
    qz_profiles  ||--o{ qz_attempts  : "player_id — 응시한다"
    qz_contests  ||--o{ qz_questions : "contest_id (on delete cascade)"
    qz_contests  ||--o{ qz_attempts  : "contest_id"
    qz_attempts  ||--o{ qz_responses : "attempt_id (on delete cascade)"
    qz_questions ||--o{ qz_responses : "question_id"

    auth_users {
        uuid id PK "Supabase 가 관리"
        text email
    }
    qz_profiles {
        uuid        user_id      PK "FK auth.users"
        text        display_name
        text        role            "setter | player"
        timestamptz created_at
    }
    qz_contests {
        uuid        id           PK
        uuid        setter_id    FK
        text        title
        timestamptz starts_at
        timestamptz ends_at
        text        source_text     "대회 자료"
        timestamptz source_saved_at
        timestamptz created_at
    }
    qz_questions {
        uuid        id              PK
        uuid        contest_id      FK
        text        body
        jsonb       choices            "선택지 4개"
        int         correct_choice     "섞기 전 1~4"
        boolean     approved
        text        criterion          "판단 기준"
        text        evidence           "근거 문장"
        text        evidence_source    "근거의 출처"
        text        origin             "manual | ai"
        timestamptz created_at
        timestamptz approved_at
    }
    qz_attempts {
        uuid        id             PK
        uuid        contest_id     FK
        uuid        player_id      FK
        timestamptz started_at
        timestamptz submitted_at
        int         score
        int         leave_count       "이탈 횟수"
        uuid_arr    question_order    "섞은 문항 순서"
        jsonb       choice_order      "섞은 선택지 순서"
        timestamptz created_at
        int         elapsed_sec       "생성열"
        boolean     is_late           "생성열"
    }
    qz_responses {
        uuid attempt_id  PK "FK qz_attempts"
        uuid question_id PK "FK qz_questions"
        int  choice         "섞기 전 1~4"
    }
```

---

## 2. 테이블 5개

공고 2.7.3항이 이름을 고정한 테이블은 이 5개다. 이름을 하나도 바꾸지 않았다.

| 테이블 | 무엇을 담나 | 행 1개의 뜻 |
|---|---|---|
| `qz_profiles` | 사람 | 로그인한 사람 1명의 보일 이름과 역할 |
| `qz_contests` | 대회 | 출제자가 연 대회 1개 |
| `qz_questions` | 문항 | 어느 대회의 4지선다 문항 1개 |
| `qz_attempts` | 응시 | 어떤 사람이 어떤 대회를 푼 1회 |
| `qz_responses` | 답안 | 어떤 응시에서 어떤 문항에 고른 번호 1개 |

### 2.1 `qz_profiles` — 사람

로그인 자체는 Supabase 가 `auth.users` 에 담는다. 이 앱이 쓰는 값(보일 이름, 역할)만
따로 둔다.

- `user_id` 는 기본키이면서 `auth.users.id` 를 가리키는 외래키다. 사람 1명당 1행이다.
- 공고 2.1절이 **역할을 한 번 정하면 못 바꾸게** 하므로, `role` 은 `setter` 또는
  `player` 만 들어가게 검사 제약을 걸고, 바꾸려 하면 트리거가 막는다.
- 공고 2.3절 4번이 순위표에 **이메일을 보이지 못하게** 하므로, 이메일은 이 표에 복사하지
  않는다. 순위표는 `display_name` 만 쓴다.
- CLAUDE.md 2장대로 `role` 을 다른 테이블로 옮기지 않았다.

### 2.2 `qz_contests` — 대회

- `source_text` 가 출제자가 붙여 넣은 **대회 자료**다. 공고 2.5절 4번이 대회 자료를
  DB 에 저장하라고 했고, 테이블과 열 이름은 자유라서 대회 행에 함께 두었다.
- 대회 길이는 검사 제약 `qz_contests_length_chk` 가 **6분 이상 24시간 이하**로 막는다
  (공고 2.2절 3번).

### 2.3 `qz_questions` — 문항

- `choices` 는 선택지 4개의 `jsonb` 배열이고, 검사 제약이 길이 4를 강제한다.
- `correct_choice` 는 **섞기 전** 순서의 1~4다 (공고 2.7.3항). 섞는 일은 응시마다 따로
  하고 그 순서는 `qz_attempts` 에 담으므로, 문항 자체는 섞이지 않은 원본으로 남는다.
- `criterion`, `evidence`, `evidence_source` 가 공고 2.5절 4번이 저장하라고 한
  판단 기준·근거 문장·근거의 출처다. 이름이 자유인 열이라 문항 행에 함께 두었다.
- `origin` 은 손으로 넣은 문항(`manual`)과 AI 초안(`ai`)을 구분한다. 공고가 요구하지는
  않지만, 보고서에서 AI 초안을 따로 세려면 필요하다.

### 2.4 `qz_attempts` — 응시

- **한 대회에 한 번만 응시**(공고 2.2절 4번)는 유일 제약
  `UNIQUE (contest_id, player_id)` 가 DB 에서 막는다. 새로고침이나 재진입은 이 행을
  다시 찾아 **이어 푸는** 것이지 새 행이 아니다.
- `question_order`, `choice_order` 가 그 응시에만 적용된 섞은 순서다(공고 2.2절 4번).
  응시 행에 적어 두므로 재진입해도 같은 순서가 나온다.
- `leave_count` 가 화면 이탈 횟수다. 기록만 하고 점수에 쓰지 않는다(공고 2.2절 7번).
- `elapsed_sec` 과 `is_late` 는 **생성열**이다. DB 가 `submitted_at - started_at` 으로
  직접 계산하므로 앱이 값을 써 넣을 수 없다. 걸린 시간은 초 단위 버림,
  제한 시간은 300초다(공고 2.2절 5번·6번). 시각 판정을 서버에 묶어 두는 장치다.

### 2.5 `qz_responses` — 답안

- 기본키가 `(attempt_id, question_id)` 라서 **한 응시에서 한 문항에 1행**만 남는다.
  같은 문항에 두 번 답할 수 없다.
- `choice` 도 **섞기 전** 번호 1~4다(공고 2.7.3항). 화면에서 섞어 보여 준 순서를
  서버가 원래 번호로 되돌려 저장하므로, 채점은 섞기와 무관하게 맞는다.

---

## 3. 관계 7개

| | 부모 | 자식 | 외래키 | 많기 | 지울 때 |
|---|---|---|---|---|---|
| ① | `auth.users` | `qz_profiles` | `user_id` | 1 : 1 | `cascade` |
| ② | `qz_profiles` | `qz_contests` | `setter_id` | 1 : 여럿 | 막음 |
| ③ | `qz_profiles` | `qz_attempts` | `player_id` | 1 : 여럿 | 막음 |
| ④ | `qz_contests` | `qz_questions` | `contest_id` | 1 : 여럿 | `cascade` |
| ⑤ | `qz_contests` | `qz_attempts` | `contest_id` | 1 : 여럿 | 막음 |
| ⑥ | `qz_attempts` | `qz_responses` | `attempt_id` | 1 : 여럿 | `cascade` |
| ⑦ | `qz_questions` | `qz_responses` | `question_id` | 1 : 여럿 | 막음 |

`qz_responses` 는 ⑥과 ⑦이 만나는 **연결 테이블**이다. 응시와 문항은 여럿 대 여럿이고,
그 사이에 「고른 번호」라는 값이 하나 붙는다.

지울 때를 나눈 까닭

- `cascade` 를 준 셋(①④⑥)은 **부모가 없으면 뜻이 없는** 것들이다. 사람이 지워지면
  그 사람의 프로필, 대회가 지워지면 그 대회의 문항, 응시가 지워지면 그 응시의 답안.
- 나머지 넷은 일부러 막았다. 응시 기록이 남아 있는 대회나 사람이 조용히 사라지면
  순위표가 어긋난다.

---

## 4. 공고 2.7.3항과 1:1 대조

공고가 이름을 고정한 열이 모두 그 이름 그대로 있다. 2026-12-11 에 실제 DB 를 조회해
확인했다.

| 테이블 | 공고가 요구한 열 | 있나 | 더한 열 |
|---|---|---|---|
| `qz_profiles` | `user_id`, `display_name`, `role` | 3/3 | `created_at` |
| `qz_contests` | `id`, `setter_id`, `title`, `starts_at`, `ends_at` | 5/5 | `source_text`, `source_saved_at`, `created_at` |
| `qz_questions` | `id`, `contest_id`, `body`, `choices`, `correct_choice`, `approved` | 6/6 | `criterion`, `evidence`, `evidence_source`, `origin`, `created_at`, `approved_at` |
| `qz_attempts` | `id`, `contest_id`, `player_id`, `started_at`, `submitted_at`, `score` | 6/6 | `leave_count`, `question_order`, `choice_order`, `created_at`, `elapsed_sec`, `is_late` |
| `qz_responses` | `attempt_id`, `question_id`, `choice` | 3/3 | 없음 |

더한 열은 공고 2.7.2항(「목록에 없는 테이블·열은 추가해도 됨」)이 허용한 범위다.
`README.md` 4장에도 적었다.

---

## 5. DB 가 직접 막는 것

공고 2.4절은 금지 동작을 **화면에서 끝내지 말고 서버·DB 에서도 막으라**고 한다.
화면과 서버 코드 말고 DB 자체가 막는 것만 적는다.

### 검사 제약과 유일 제약

| 제약 | 막는 것 | 공고 |
|---|---|---|
| `qz_contests_length_chk` | 대회 길이가 6분 미만이거나 24시간 초과 | 2.2절 3번 |
| `qz_attempts_once` (UNIQUE) | 한 대회에 두 번째 응시 | 2.2절 4번 |
| `qz_questions_choices_check` | 선택지가 4개가 아님 | 2.7.3항 |
| `qz_questions_correct_choice_check` | 정답 번호가 1~4 밖 | 2.7.3항 |
| `qz_responses_choice_check` | 고른 번호가 1~4 밖 | 2.7.3항 |
| `qz_profiles_role_check` | `setter`·`player` 가 아닌 역할 | 2.1절 |

### 트리거 5개

조회해 보니 실제로 5개가 붙어 있다.

| 트리거 | 붙은 표 | 막는 것 | 공고 |
|---|---|---|---|
| `qz_questions_lock_after_start` | `qz_questions` | 시작 시각이 지난 대회의 문항 추가·수정·삭제·승인 | 2.2절 3번 |
| `qz_contests_lock_times_after_start` | `qz_contests` | 시작 뒤 시작·종료 시각 변경 | 2.2절 3번 |
| `qz_profiles_lock_role` | `qz_profiles` | 역할 바꾸기 | 2.1절 |
| `qz_attempts_lock_after_submit` | `qz_attempts` | 제출 뒤 점수·제출 시각 변경, 시작 시각 조작 | 2.3절 5번 |
| `qz_responses_lock_after_submit` | `qz_responses` | 제출 뒤 답안 고치기 | 2.2절 4번 |

시각 판정은 전부 DB 서버 시각 `now()` 로 한다. 브라우저 시각은 쓰지 않는다.

---

## 6. 접근 설정

공고 2.7.1항의 7장 방식과 8장 방식을 함께 썼다. 2026-12-11 조회 결과다.

| | 값 |
|---|---|
| RLS | 5개 테이블 모두 켬 |
| 정책 | **0개** (일부러 하나도 두지 않았다) |
| `anon` 테이블 권한 | **0건** |
| `authenticated` 테이블 권한 | **0건** |
| `service_role` 테이블 권한 | 7종 |

정책이 없으면 RLS 를 우회하지 못하는 역할의 행 접근은 전부 거부된다. 브라우저가 쥐는
publishable 키는 `anon`·`authenticated` 로 접속하므로 DB 에 닿지 못한다. 모든 읽기·쓰기는
secret 키를 쥔 서버 코드(`service_role`)를 거치고, 서버가 역할·시각·소유권을 검사한 뒤
필요한 데이터만 골라 내려보낸다.
