-- db/schema.sql — 마감 판의 DB 정의 (공고 2.7.2항)
--
-- 기준 문서: docs/기말_과제_공고_261204.md, docs/DESIGN.md
-- 대상 프로젝트: Supabase `quiz-contest-final` (ref: esjcxvlnqgidgvpufadg)
--
-- 이 파일은 실제로 적용된 상태를 그대로 적은 것이다.
-- 처음 쓰던 프로젝트(ref: rjtbybprpblojalcffwv)를 지우고 새로 만들었으며,
-- 새 프로젝트에는 이 파일 1~4장을 마이그레이션 qz_schema_full 로 한 번에
-- 적용했다. 적용 뒤 조회한 값은 아래와 같다.
--   - qz_ 테이블 5개, 모두 RLS 켜짐(relrowsecurity = true), 정책 0개
--   - anon·authenticated 권한 0건
--   - service_role 권한 7종
--       4종은 아래 4장이 준 것: select, insert, update, delete
--       3종은 이 스키마의 기본 권한에서 온 것: references, trigger, truncate
--   - publishable 키로 5개 테이블 select → 전부 HTTP 401 (42501)
--   - secret 키로 5개 테이블 select → 전부 HTTP 200, 0행
--
-- 트리거 5개가 붙어 있다 (아래 5장·6장). 2026-12-11 에 조회해 확인한 목록:
--   qz_attempts  → qz_attempts_lock_after_submit
--   qz_contests  → qz_contests_lock_times_after_start
--   qz_profiles  → qz_profiles_lock_role
--   qz_questions → qz_questions_lock_after_start
--   qz_responses → qz_responses_lock_after_submit
--
-- 이 머리글은 커밋 dbcb758 부터 2026-12-11 까지 「현재 트리거 0개」라고 잘못
-- 적혀 있었다. 같은 커밋이 5장·6장의 트리거를 더하면서 머리글을 고치지 않았다.


-- ============================================================
-- 1. 테이블과 제약
--    공고 2.7.3항의 테이블 이름과 열 이름은 그대로 쓴다.
--    더한 열은 README.md 4장에 적었다 (공고 2.7.2항이 허용한 범위).
-- ============================================================

create table if not exists qz_profiles (
  user_id      uuid        primary key references auth.users (id) on delete cascade,
  display_name text        not null check (btrim(display_name) <> ''),
  role         text        not null check (role in ('setter', 'player')),
  created_at   timestamptz not null default now()
);

create table if not exists qz_contests (
  id              uuid        primary key default gen_random_uuid(),
  setter_id       uuid        not null references qz_profiles (user_id),
  title           text        not null check (btrim(title) <> ''),
  starts_at       timestamptz not null,
  ends_at         timestamptz not null,
  source_text     text,
  source_saved_at timestamptz,
  created_at      timestamptz not null default now(),
  -- 공고 2.2절 3번: 대회 길이는 6분 이상 24시간 이하
  constraint qz_contests_length_chk check (
    ends_at - starts_at >= interval '6 minutes' and
    ends_at - starts_at <= interval '24 hours'
  )
);

create table if not exists qz_questions (
  id              uuid        primary key default gen_random_uuid(),
  contest_id      uuid        not null references qz_contests (id) on delete cascade,
  body            text        not null check (btrim(body) <> ''),
  -- 공고 2.7.3항: choices 는 선택지 4개의 배열
  choices         jsonb       not null check (jsonb_array_length(choices) = 4),
  -- 공고 2.7.3항: correct_choice 는 섞기 전 순서의 1~4
  correct_choice  int         not null check (correct_choice between 1 and 4),
  approved        boolean     not null default false,
  criterion       text,
  evidence        text,
  evidence_source text,
  origin          text        not null default 'manual' check (origin in ('manual', 'ai')),
  created_at      timestamptz not null default now(),
  approved_at     timestamptz
);

create table if not exists qz_attempts (
  id             uuid        primary key default gen_random_uuid(),
  contest_id     uuid        not null references qz_contests (id),
  player_id      uuid        not null references qz_profiles (user_id),
  started_at     timestamptz not null default now(),
  submitted_at   timestamptz,
  score          int,
  leave_count    int         not null default 0 check (leave_count >= 0),
  question_order uuid[]      not null,
  choice_order   jsonb       not null,
  created_at     timestamptz not null default now(),
  -- 공고 2.2절 6번: 걸린 시간은 초 단위, 소수점 아래 버림
  elapsed_sec    int generated always as (
    case when submitted_at is null then null
         else floor(extract(epoch from (submitted_at - started_at)))::int
    end
  ) stored,
  -- 공고 2.2절 5번: 제한 시간 300초를 넘기면 지각 제출
  -- 공고 2.2절 6번이 「걸린 시간은 초 단위, 소수점 아래 버림」이라 했으므로
  -- 지각 판정도 버림한 초로 한다. 앱의 lib/attempt.ts isLate 와 같은 식이다.
  --
  -- 2026-12-11 까지는 (submitted_at - started_at) > interval '300 seconds' 였다.
  -- 버림이 없어 경과 300.001~300.999초 구간에서 앱과 갈렸다. 그 구간에서 앱은
  -- 「제출」로 보아 점수를 주는데 순위표는 DB 를 믿고 그 행을 뺐다.
  -- 마이그레이션 qz_fix_is_late_floor 로 고쳤다.
  is_late        boolean generated always as (
    case when submitted_at is null then null
         else floor(extract(epoch from (submitted_at - started_at))) > 300
    end
  ) stored,
  -- 공고 2.2절 4번: 한 대회에 한 번만 응시
  constraint qz_attempts_once unique (contest_id, player_id)
);

create table if not exists qz_responses (
  attempt_id  uuid not null references qz_attempts (id) on delete cascade,
  question_id uuid not null references qz_questions (id),
  -- 공고 2.7.3항: choice 는 섞기 전 순서의 1~4
  choice      int  not null check (choice between 1 and 4),
  -- 문항당 1행 보장
  primary key (attempt_id, question_id)
);

create index if not exists qz_contests_starts_at_idx
  on qz_contests (starts_at);

create index if not exists qz_questions_contest_approved_idx
  on qz_questions (contest_id, approved);

create index if not exists qz_attempts_contest_idx
  on qz_attempts (contest_id);

create index if not exists qz_responses_attempt_idx
  on qz_responses (attempt_id);


-- ============================================================
-- 2. 접근 제한 (1층) — RLS 전면 차단
--    공고 2.7.1항의 강의 8장 방식. DESIGN 3.2절.
--    RLS 를 켜고 정책을 하나도 두지 않는다.
--    정책이 없으면 RLS 를 우회하지 못하는 역할의 행 접근은 모두 거부된다.
-- ============================================================

alter table qz_profiles  enable row level security;
alter table qz_contests  enable row level security;
alter table qz_questions enable row level security;
alter table qz_attempts  enable row level security;
alter table qz_responses enable row level security;

-- 정책은 의도적으로 하나도 만들지 않는다. (create policy 없음)


-- ============================================================
-- 3. 접근 제한 (2층) — 테이블 권한 회수
--    RLS 는 행 단위 select / insert / update / delete 에만 적용되고
--    truncate 에는 적용되지 않는다. truncate 는 테이블 권한으로만 막히므로
--    anon·authenticated 의 권한을 전부 회수한다.
--    브라우저가 쥐는 publishable 키는 이 두 역할로 접속한다.
--    모든 읽기·쓰기는 서버 코드(secret 키)를 거친다. DESIGN 3.2절.
-- ============================================================

revoke all on table
  public.qz_profiles,
  public.qz_contests,
  public.qz_questions,
  public.qz_attempts,
  public.qz_responses
from anon, authenticated;


-- ============================================================
-- 4. 서버 경로만 열기 — service_role 에 읽기·쓰기 부여
--    secret 키로 보낸 요청은 service_role 로 실행된다.
--    이 스키마의 기본 권한이 service_role 에게 Dxtm(truncate·references·
--    trigger·maintain)만 주어서, 테이블을 만든 직후에는 service_role 도
--    select 조차 하지 못한다. 실제로 secret 키 요청이 HTTP 403(42501)으로
--    거부되는 것을 확인하고 아래를 더했다.
--    truncate 는 앱이 쓸 일이 없으므로 주지 않는다.
-- ============================================================

grant select, insert, update, delete on table
  public.qz_profiles,
  public.qz_contests,
  public.qz_questions,
  public.qz_attempts,
  public.qz_responses
to service_role;


-- ============================================================
-- 5. 시작 시각이 지난 뒤의 변경 차단 (트리거)
--
-- 공고 2.2절 3번
--   「대회의 시작 시각이 지나면 출제자도 그 대회의 문항, 정답, 시작 시각,
--     종료 시각을 고칠 수 없으며, 문항을 추가하거나, 삭제하거나, 승인하거나,
--     승인을 취소할 수도 없음」
--
-- 서버 코드(lib/auth/contest-guard.ts)가 이미 막지만, 화면·서버에서 끝내지
-- 않고 DB 에서도 막는다 (공고 2.4절, 3.1.1항 허점 점검).
-- 시각 판정은 DB 서버 시각 now() 로 한다. 브라우저 시각은 쓰지 않는다.
--
-- 적용한 마이그레이션: qz_lock_after_start
--
-- 실제로 돌려 확인한 것
--   시작 뒤 문항 추가        → 막힘
--   시작 뒤 종료 시각 변경   → 막힘
--   시작 뒤 자료(source_text) 변경 → 통과 (시각이 아니므로 막지 않음)
--   대회 삭제                → 성공 (cascade 가 트리거에 막히지 않음)
--   시작 전 문항 추가        → 성공 (막지 않아야 맞음)
-- ============================================================

create or replace function qz_block_question_edit_after_start()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contest_id uuid;
  v_starts_at  timestamptz;
begin
  if tg_op = 'DELETE' then
    v_contest_id := old.contest_id;
  else
    v_contest_id := new.contest_id;
  end if;

  select starts_at into v_starts_at from qz_contests where id = v_contest_id;

  -- 대회가 이미 지워졌으면(cascade) v_starts_at 이 null 이다. 그때는 막지 않는다.
  if v_starts_at is not null and now() >= v_starts_at then
    raise exception
      '공고 2.2절 3번: 시작 시각이 지난 대회의 문항은 추가·수정·삭제·승인할 수 없습니다.'
      using errcode = 'check_violation';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists qz_questions_lock_after_start on qz_questions;
create trigger qz_questions_lock_after_start
  before insert or update or delete on qz_questions
  for each row execute function qz_block_question_edit_after_start();

create or replace function qz_block_contest_time_change_after_start()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if now() >= old.starts_at
     and (new.starts_at is distinct from old.starts_at
          or new.ends_at is distinct from old.ends_at) then
    raise exception
      '공고 2.2절 3번: 시작 시각이 지난 대회의 시작·종료 시각은 고칠 수 없습니다.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists qz_contests_lock_times_after_start on qz_contests;
create trigger qz_contests_lock_times_after_start
  before update on qz_contests
  for each row execute function qz_block_contest_time_change_after_start();


-- ============================================================
-- 6. 역할 고정과 제출 뒤 변경 차단 (트리거)
--
-- 공고 2.1절: 역할은 처음 정한 뒤에는 바꿀 수 없어야 한다.
-- 공고 2.2절 4번: 제출한 답안은 고칠 수 없다.
-- 공고 2.3절 5번: 「누구도 남의 답안, 점수, 역할을 변경할 수 없고, 자기 것도 마찬가지임」
--
-- 응시의 started_at 은 제한 시간 판정의 기준이므로 제출 전이든 후든 못 바꾼다.
-- 바꿀 수 있으면 제한 시간을 늘릴 수 있다.
--
-- 적용한 마이그레이션: qz_lock_after_submit_and_role
--
-- 실제로 돌려 확인한 것
--   역할 바꾸기            → 막힘
--   같은 대회 두 번째 응시 → 막힘 (unique 제약 qz_attempts_once)
--   제출 전 답안 넣기      → 성공 (막지 않아야 맞음)
--   제출 뒤 답안 고치기    → 막힘
--   제출 뒤 점수 고치기    → 막힘
--   시작 시각 조작         → 막힘
--   제출 전 이탈 횟수 올리기 → 성공 (막지 않아야 맞음)
-- ============================================================

create or replace function qz_block_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    raise exception '공고 2.1절: 역할은 한 번 정하면 바꿀 수 없습니다.'
      using errcode = 'check_violation';
  end if;
  if new.user_id is distinct from old.user_id then
    raise exception '사용자 id 는 바꿀 수 없습니다.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists qz_profiles_lock_role on qz_profiles;
create trigger qz_profiles_lock_role
  before update on qz_profiles
  for each row execute function qz_block_role_change();

create or replace function qz_block_attempt_change_after_submit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.started_at is distinct from old.started_at
     or new.player_id is distinct from old.player_id
     or new.contest_id is distinct from old.contest_id then
    raise exception '응시의 시작 시각·응시자·대회는 바꿀 수 없습니다.'
      using errcode = 'check_violation';
  end if;

  if old.submitted_at is not null then
    if new.submitted_at is distinct from old.submitted_at
       or new.score is distinct from old.score
       or new.question_order is distinct from old.question_order
       or new.choice_order is distinct from old.choice_order then
      raise exception '공고 2.3절 5번: 제출한 응시의 점수와 제출 시각은 바꿀 수 없습니다.'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists qz_attempts_lock_after_submit on qz_attempts;
create trigger qz_attempts_lock_after_submit
  before update on qz_attempts
  for each row execute function qz_block_attempt_change_after_submit();

create or replace function qz_block_response_change_after_submit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_attempt_id   uuid;
  v_submitted_at timestamptz;
  v_exists       boolean;
begin
  if tg_op = 'DELETE' then
    v_attempt_id := old.attempt_id;
  else
    v_attempt_id := new.attempt_id;
  end if;

  select true, submitted_at into v_exists, v_submitted_at
  from qz_attempts where id = v_attempt_id;

  -- 응시가 이미 지워졌으면(cascade) 막지 않는다.
  if v_exists is null then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;

  if v_submitted_at is not null then
    raise exception '공고 2.2절 4번: 제출한 답안은 고칠 수 없습니다.'
      using errcode = 'check_violation';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists qz_responses_lock_after_submit on qz_responses;
create trigger qz_responses_lock_after_submit
  before insert or update or delete on qz_responses
  for each row execute function qz_block_response_change_after_submit();


-- ============================================================
-- 적용 뒤 확인용 조회
--   기대값: 5개 테이블 모두 RLS true, 정책 0개, anon·authenticated 권한 0건
-- ============================================================
--
-- select c.relname,
--        c.relrowsecurity as rls_enabled,
--        (select count(*) from pg_policies p
--           where p.schemaname = 'public' and p.tablename = c.relname) as policy_count,
--        (select count(*) from information_schema.role_table_grants g
--           where g.table_schema = 'public' and g.table_name = c.relname
--             and g.grantee = 'anon') as grants_anon,
--        (select count(*) from information_schema.role_table_grants g
--           where g.table_schema = 'public' and g.table_name = c.relname
--             and g.grantee = 'authenticated') as grants_authenticated
-- from pg_class c
-- join pg_namespace n on n.oid = c.relnamespace
-- where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'qz_%'
-- order by c.relname;
