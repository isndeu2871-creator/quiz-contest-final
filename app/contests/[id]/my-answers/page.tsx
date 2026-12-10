// 내 답안 화면 (공고 2.3절 2번·3번, 2.6.7항).
//
// 누가 보는가
//   - 자기 답안만 본다 (공고 2.3절 3번). 남의 답안은 정답 공개 시각 뒤에도 볼 수 없다.
//     → 로그인한 사람의 응시만 player_id 로 골라 읽는다. 응시 id 를 주소로 받지 않는다.
//
// 언제 정답을 보여 주는가
//   - 정답 공개 시각 = 종료 시각 + 제한 시간 (공고 2.3절 1번).
//   - 그 전에는 correct_choice 를 DB에서 아예 읽지 않는다. 화면에 숨기는 것만으로는
//     망 응답에 정답이 남으므로 (공고 2.4절: 표시만으로 끝내지 않는다).
//   - 그 전에는 my-answer-row 안에 정답이나 맞고 틀림에 관한 글을 두지 않는다.
//     「정답」, 「오답」, 「맞음」, 「틀림」, ✓ 를 쓰지 않는다 (공고 2.6.7항).
//   - 점수는 제출한 뒤 바로 보여 준다 (공고 2.3절 2번). 점수는 맞고 틀림을 문항별로
//     알려 주지 않으므로 공개 시각 전에도 보여 주어도 된다.

import Link from "next/link";
import { notFound } from "next/navigation";

import { getCurrentProfile } from "@/lib/auth/profile";
import { ATTEMPT_LIMIT_SEC } from "@/lib/attempt";
import { formatKst } from "@/lib/kst";
import { answersRevealAt, answersRevealed } from "@/lib/leaderboard";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type QuestionRow = {
  id: string;
  body: string;
  choices: string[];
  correct_choice?: number;
};

export default async function MyAnswersPage({
  params,
}: PageProps<"/contests/[id]/my-answers">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const admin = createAdminClient();

  const { data: contest } = await admin
    .from("qz_contests")
    .select("id, title, ends_at")
    .eq("id", id)
    .maybeSingle<{ id: string; title: string; ends_at: string }>();

  if (!contest) notFound();

  const back = (
    <Link href={`/contests/${contest.id}`} className="text-sm underline underline-offset-2">
      ← 대회 화면
    </Link>
  );

  const { userId } = await getCurrentProfile();
  if (!userId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {back}
        <h1 className="mt-4 text-2xl font-bold">내 답안</h1>
        <p className="mt-4 text-sm">
          로그인해야 자기 답안을 볼 수 있습니다.{" "}
          <Link href="/login" className="underline underline-offset-2">
            로그인
          </Link>
        </p>
      </div>
    );
  }

  const { data: attempt } = await admin
    .from("qz_attempts")
    .select("id, score, elapsed_sec, is_late, submitted_at, question_order")
    .eq("contest_id", contest.id)
    .eq("player_id", userId) // 자기 응시만 (공고 2.3절 3번)
    .maybeSingle<{
      id: string;
      score: number | null;
      elapsed_sec: number | null;
      is_late: boolean | null;
      submitted_at: string | null;
      question_order: string[] | null;
    }>();

  if (!attempt) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {back}
        <h1 className="mt-4 text-2xl font-bold">내 답안</h1>
        <p className="mt-4 text-sm">이 대회에 응시한 기록이 없습니다.</p>
      </div>
    );
  }

  if (!attempt.submitted_at) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        {back}
        <h1 className="mt-4 text-2xl font-bold">내 답안</h1>
        <p className="mt-4 text-sm">
          아직 제출하지 않았습니다.{" "}
          <Link
            href={`/contests/${contest.id}/attempt`}
            className="underline underline-offset-2"
          >
            이어 풀기
          </Link>
        </p>
      </div>
    );
  }

  const now = new Date();
  const revealed = answersRevealed(new Date(contest.ends_at), ATTEMPT_LIMIT_SEC, now);

  // 공개 시각 전에는 correct_choice 를 고르지 않는다 (공고 2.3절 1번).
  const { data: questions } = await admin
    .from("qz_questions")
    .select(revealed ? "id, body, choices, correct_choice" : "id, body, choices")
    .eq("contest_id", contest.id)
    .eq("approved", true)
    .returns<QuestionRow[]>();

  const { data: responses } = await admin
    .from("qz_responses")
    .select("question_id, choice")
    .eq("attempt_id", attempt.id)
    .returns<{ question_id: string; choice: number }[]>();

  const chosen = new Map<string, number>();
  for (const r of responses ?? []) chosen.set(r.question_id, r.choice);

  const byId = new Map<string, QuestionRow>();
  for (const q of questions ?? []) byId.set(q.id, q);

  // 응시자가 본 차례 그대로 보여 준다.
  const order = (attempt.question_order ?? []).filter((qid) => byId.has(qid));
  const ordered = order.length > 0 ? order.map((qid) => byId.get(qid)!) : (questions ?? []);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {back}
      <h1 className="mt-4 text-2xl font-bold">내 답안</h1>
      <p className="mt-1 text-sm text-black/70 dark:text-white/70">{contest.title}</p>

      <section
        data-testid="my-answers"
        className="mt-6 rounded-lg border border-black/15 p-4 dark:border-white/20"
      >
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
          <p className="text-sm">
            점수 <span data-testid="my-score" className="text-xl font-bold">{attempt.score ?? 0}</span>
          </p>
          <p className="text-sm text-black/70 dark:text-white/70">
            걸린 시간 {attempt.elapsed_sec ?? 0}초
          </p>
          <p className="text-sm text-black/70 dark:text-white/70">
            제출 {formatKst(attempt.submitted_at)}
          </p>
        </div>

        {attempt.is_late ? (
          <p className="mt-2 text-sm text-red-700 dark:text-red-400">
            제한 시간({ATTEMPT_LIMIT_SEC}초)이 지난 뒤 제출해 0점입니다. (공고 2.2절 5번)
          </p>
        ) : null}

        {revealed ? (
          <p className="mt-2 text-xs text-black/60 dark:text-white/60">
            정답 공개 시각이 지났습니다.
          </p>
        ) : (
          <p className="mt-2 text-xs text-black/60 dark:text-white/60">
            문항별 채점 결과는 {formatKst(answersRevealAt(new Date(contest.ends_at), ATTEMPT_LIMIT_SEC))}{" "}
            뒤에 볼 수 있습니다. (공고 2.3절 1번)
          </p>
        )}

        <ol className="mt-4 space-y-3">
          {ordered.map((q, i) => {
            const mine = chosen.get(q.id);
            const mineText = mine ? q.choices[mine - 1] : null;
            return (
              <li
                key={q.id}
                data-testid="my-answer-row"
                className="rounded-md border border-black/10 p-3 text-sm dark:border-white/15"
              >
                {/* 공개 시각 전에는 이 행 안에 정답·맞고 틀림에 관한 글을 두지 않는다
                    (공고 2.6.7항). 아래 이름표는 그 낱말을 쓰지 않는다. */}
                <p className="font-medium">
                  {i + 1}. {q.body}
                </p>
                <p className="mt-2 text-black/70 dark:text-white/70">
                  내가 고른 것:{" "}
                  <span data-testid="my-choice" className="text-black dark:text-white">
                    {mineText ?? "(고르지 않음)"}
                  </span>
                </p>
                {revealed && q.correct_choice ? (
                  <p className="mt-1 text-black/70 dark:text-white/70">
                    정답:{" "}
                    <span data-testid="correct-choice" className="text-black dark:text-white">
                      {q.choices[q.correct_choice - 1]}
                    </span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
