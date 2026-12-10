// 응시 화면 (공고 3.1.1항 기본 기능 ③).
//
// 공고 2.6.1항(12/04 보완): 그 응시의 문항 전체를 1개 화면에 보여 준다.
// 공고 2.2절 4번: 새로 고치거나 다시 들어와도 새 응시가 아니라 같은 응시를 이어 푼다.
//   → 이 화면은 응시를 만들지 않는다. 이미 있는 응시를 그대로 보여 줄 뿐이다.
// 공고 2.2절 5번(12/04 보완): 제한 시간이 지난 뒤 다시 들어와도 문항과 선택지가
//   남아 있어 답을 고르고 제출할 수 있어야 한다.
//   → 그래서 시간이 지났다고 문항을 감추지 않는다.
//
// 내려보내지 않는 것 (공고 2.3절 1번)
//   정답(correct_choice), 근거 문장, 판단 기준, 출처, 다른 사람의 답안.
//   정답은 정답 공개 시각 전에는 출제자 말고 누구도 볼 수 없다.

import Link from "next/link";
import { notFound } from "next/navigation";

import AttemptForm, { type AttemptQuestion } from "./attempt-form";
import { ATTEMPT_LIMIT_SEC, elapsedSec, isLate } from "@/lib/attempt";
import { getCurrentProfile } from "@/lib/auth/profile";
import { formatKst } from "@/lib/kst";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AttemptRow = {
  id: string;
  started_at: string;
  submitted_at: string | null;
  score: number | null;
  leave_count: number;
  question_order: string[];
  choice_order: Record<string, number[]>;
};

export default async function AttemptPage({
  params,
}: PageProps<"/contests/[id]/attempt">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { userId } = await getCurrentProfile();

  const admin = createAdminClient();
  const { data: contest } = await admin
    .from("qz_contests")
    .select("id, title, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle<{ id: string; title: string; starts_at: string; ends_at: string }>();

  if (!contest) notFound();

  const back = (
    <Link href={`/contests/${id}`} className="text-sm underline underline-offset-2">
      ← 대회 화면
    </Link>
  );

  if (!userId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {back}
        <h1 className="mt-4 text-2xl font-bold">{contest.title}</h1>
        <p className="mt-4 text-sm">
          응시하려면 <Link href="/login" className="underline">로그인</Link>해야 합니다.
        </p>
      </div>
    );
  }

  const { data: attempt } = await admin
    .from("qz_attempts")
    .select("id, started_at, submitted_at, score, leave_count, question_order, choice_order")
    .eq("contest_id", id)
    .eq("player_id", userId)
    .maybeSingle<AttemptRow>();

  if (!attempt) {
    // 응시를 시작하지 않았다. 여기서 만들지 않는다 — start-attempt 로만 시작한다.
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {back}
        <h1 className="mt-4 text-2xl font-bold">{contest.title}</h1>
        <p className="mt-4 text-sm">
          아직 이 대회에 응시를 시작하지 않았습니다. 대회 화면에서 시작하세요.
        </p>
      </div>
    );
  }

  const now = new Date(); // 서버 시각
  const startedAt = new Date(attempt.started_at);

  // 이미 제출했으면 다시 제출할 수 없다 (공고 2.2절 4번).
  if (attempt.submitted_at) {
    const submittedAt = new Date(attempt.submitted_at);
    const late = isLate(startedAt, submittedAt);
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {back}
        <h1 className="mt-4 text-2xl font-bold">{contest.title}</h1>
        <p data-testid="result" className="mt-4 text-sm font-medium">
          {late
            ? `지각 — 제한 시간 300초가 지난 뒤(${elapsedSec(startedAt, submittedAt)}초) 제출해 0점입니다.`
            : `제출 — ${elapsedSec(startedAt, submittedAt)}초 걸렸습니다.`}
        </p>
        {/* 공고 2.3절 2번: 응시자는 제출한 뒤 자기 점수를 바로 확인할 수 있다. */}
        <p className="mt-2 text-sm text-black/70 dark:text-white/70">
          점수 {attempt.score ?? 0}점
          <br />
          제출한 답안은 고칠 수 없습니다. (공고 2.2절 4번)
          <br />
          제출 시각 {formatKst(submittedAt)}
        </p>
        <p className="mt-4 text-sm">
          <Link
            href={`/contests/${id}/my-answers`}
            data-testid="my-answers-link"
            className="underline underline-offset-2"
          >
            내 답안 보기
          </Link>
        </p>
      </div>
    );
  }

  // 문항을 응시자별 차례대로 꺼낸다. 정답은 읽지 않는다.
  const { data: questions } = await admin
    .from("qz_questions")
    .select("id, body, choices")
    .eq("contest_id", id)
    .eq("approved", true)
    .returns<{ id: string; body: string; choices: string[] }[]>();

  const byId = new Map((questions ?? []).map((q) => [q.id, q]));

  const shown: AttemptQuestion[] = [];
  for (const qid of attempt.question_order) {
    const q = byId.get(qid);
    if (!q) continue; // 승인이 풀린 문항 등은 건너뛴다
    const perm = attempt.choice_order?.[qid] ?? [1, 2, 3, 4];
    shown.push({
      id: q.id,
      body: q.body,
      shownChoices: perm.map((n) => ({
        number: n, // 섞기 전 번호를 그대로 값으로 보낸다 (공고 2.7.3항)
        text: String(q.choices?.[n - 1] ?? ""),
      })),
    });
  }

  const remainingSec = ATTEMPT_LIMIT_SEC - elapsedSec(startedAt, now);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {back}
      <h1 className="mt-4 text-2xl font-bold">{contest.title}</h1>
      <p className="mt-1 text-sm text-black/60 dark:text-white/60">
        응시 시작 {formatKst(startedAt)} · 문항 {shown.length}개
      </p>

      <AttemptForm
        contestId={id}
        questions={shown}
        initialLeaveCount={attempt.leave_count ?? 0}
        remainingSecAtRender={remainingSec}
      />
    </div>
  );
}
