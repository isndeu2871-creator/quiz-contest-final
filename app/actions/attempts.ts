"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  elapsedSec,
  isLate,
  makeAttemptOrder,
  scoreOf,
  startAttemptError,
} from "@/lib/attempt";
import { getCurrentProfile } from "@/lib/auth/profile";
import { blocked, type FormState } from "@/lib/form-state";
import { createAdminClient } from "@/lib/supabase/admin";

// 응시와 제출 (공고 3.1.1항 기본 기능 ③).
//
// 이 파일은 "use server" 다. async 함수 말고는 아무것도 내보내지 않는다.
//
// 시각은 모두 서버 시각(new Date())으로 판정한다. 브라우저가 보낸 시각은
// 어떤 판정에도 쓰지 않는다 (공고 2.2절 5번: 「시간은 서버 시각을 기준으로 함」).

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * 새 응시를 시작한다 (공고 2.6.6항 start-attempt).
 *
 * 막는 것
 *  - 로그인하지 않음
 *  - 역할이 응시자가 아님 (공고 2.1절, 2.1절 마지막 줄: 출제자는 자기 대회에 응시할 수 없음)
 *  - 시작 시각 전이거나 종료 시각 뒤 (공고 2.2절 3번)
 *  - 승인한 문항이 5~20개가 아님 (공고 2.2절 3번)
 *  - 이미 그 대회에 응시한 적 있음 (공고 2.2절 4번) → 새 응시를 만들지 않고 이어 풀게 한다
 */
export async function startAttempt(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const contestId = String(formData.get("contestId") ?? "");
  if (!UUID.test(contestId)) return blocked("대회를 찾을 수 없습니다.");

  const { userId, profile } = await getCurrentProfile();
  if (!userId) return blocked("로그인해야 응시할 수 있습니다.");
  if (!profile) return blocked("역할이 정해지지 않은 계정입니다.");

  const admin = createAdminClient();
  const { data: contest } = await admin
    .from("qz_contests")
    .select("id, setter_id, starts_at, ends_at")
    .eq("id", contestId)
    .maybeSingle<{ id: string; setter_id: string; starts_at: string; ends_at: string }>();

  if (!contest) return blocked("대회를 찾을 수 없습니다.");

  // 공고 2.1절: 「출제자는 자기가 만든 대회에 응시할 수 없음」
  if (contest.setter_id === userId) {
    return blocked("출제자는 자기가 개최한 대회에 응시할 수 없습니다.");
  }
  // 공고 2.1절: 응시는 응시자의 몫이다. README 에 이 해석을 적어 두었다.
  if (profile.role !== "player") {
    return blocked("응시자만 응시할 수 있습니다.");
  }

  // 공고 2.2절 4번: 한 대회에 한 번만. 이미 있으면 새로 만들지 않는다.
  const { data: existing } = await admin
    .from("qz_attempts")
    .select("id")
    .eq("contest_id", contestId)
    .eq("player_id", userId)
    .maybeSingle<{ id: string }>();

  if (existing) {
    // 새 응시가 아니라 같은 응시를 이어 풀게 한다 (공고 2.2절 4번).
    redirect(`/contests/${contestId}/attempt`);
  }

  const { data: approved } = await admin
    .from("qz_questions")
    .select("id")
    .eq("contest_id", contestId)
    .eq("approved", true)
    .returns<{ id: string }[]>();

  const ids = (approved ?? []).map((q) => q.id);

  const why = startAttemptError({
    now: new Date(), // 서버 시각
    startsAt: new Date(contest.starts_at),
    endsAt: new Date(contest.ends_at),
    approvedCount: ids.length,
  });
  if (why) return blocked(why);

  // 공고 2.2절 7번: 응시자마다 문항 순서와 선택지 순서를 섞는다.
  const { questionOrder, choiceOrder } = makeAttemptOrder(ids);

  const { error } = await admin.from("qz_attempts").insert({
    contest_id: contestId,
    player_id: userId,
    // started_at 은 DB 기본값 now() 를 쓴다. 제한 시간 판정의 기준이므로
    // 브라우저가 보낸 값은 절대 쓰지 않는다.
    question_order: questionOrder,
    choice_order: choiceOrder,
  });

  if (error) {
    // 같은 순간에 두 번 눌러 유일 제약에 걸린 경우도 여기로 온다.
    return blocked(`응시를 시작하지 못했습니다. (${error.message})`);
  }

  revalidatePath(`/contests/${contestId}`);
  redirect(`/contests/${contestId}/attempt`);
}

/**
 * 답안 제출 (공고 2.6.6항 submit-answers).
 *
 * 공고 2.2절 5번
 *  - 제한 시간이 지난 뒤 낸 답안도 접수하되 지각 제출로 기록하고 result 에 「지각」
 *  - 지각 제출은 0점
 *  - 종료 시각이 지나도 제한 시간 안에는 제출할 수 있다
 * 공고 2.2절 4번: 제출한 답안은 고칠 수 없다.
 */
export async function submitAnswers(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const contestId = String(formData.get("contestId") ?? "");
  if (!UUID.test(contestId)) return blocked("대회를 찾을 수 없습니다.");

  const { userId } = await getCurrentProfile();
  if (!userId) return blocked("로그인해야 제출할 수 있습니다.");

  const admin = createAdminClient();
  const { data: attempt } = await admin
    .from("qz_attempts")
    .select("id, contest_id, player_id, started_at, submitted_at, question_order")
    .eq("contest_id", contestId)
    .eq("player_id", userId)
    .maybeSingle<{
      id: string;
      contest_id: string;
      player_id: string;
      started_at: string;
      submitted_at: string | null;
      question_order: string[];
    }>();

  if (!attempt) return blocked("응시를 시작하지 않았습니다.");

  // 공고 2.2절 4번: 제출한 답안은 고칠 수 없다.
  if (attempt.submitted_at) return blocked("이미 제출했습니다. 답안은 고칠 수 없습니다.");

  const now = new Date(); // 서버 시각
  const startedAt = new Date(attempt.started_at);
  const late = isLate(startedAt, now);

  // 고른 답을 읽는다. 값은 섞기 전 번호 1~4 다 (공고 2.7.3항).
  const answers = new Map<string, number>();
  for (const questionId of attempt.question_order) {
    const raw = formData.get(`answer:${questionId}`);
    const n = Number(String(raw ?? ""));
    if (Number.isInteger(n) && n >= 1 && n <= 4) answers.set(questionId, n);
  }

  const { data: questions } = await admin
    .from("qz_questions")
    .select("id, correct_choice")
    .eq("contest_id", contestId)
    .eq("approved", true)
    .returns<{ id: string; correct_choice: number }[]>();

  const correctByQuestion = new Map(
    (questions ?? [])
      .filter((q) => attempt.question_order.includes(q.id))
      .map((q) => [q.id, q.correct_choice] as const),
  );

  const score = scoreOf(answers, correctByQuestion, late);

  if (answers.size > 0) {
    const rows = [...answers].map(([question_id, choice]) => ({
      attempt_id: attempt.id,
      question_id,
      choice,
    }));
    const { error: respError } = await admin.from("qz_responses").insert(rows);
    if (respError) return blocked(`답안을 저장하지 못했습니다. (${respError.message})`);
  }

  // submitted_at 도 서버 시각이다. 아직 제출하지 않은 응시만 바꾼다.
  const { error, count } = await admin
    .from("qz_attempts")
    .update({ submitted_at: now.toISOString(), score }, { count: "exact" })
    .eq("id", attempt.id)
    .is("submitted_at", null);

  if (error) return blocked(`제출하지 못했습니다. (${error.message})`);
  if (count === 0) return blocked("이미 제출했습니다. 답안은 고칠 수 없습니다.");

  // 여기서 revalidatePath 를 부르지 않는다.
  //
  // 까닭: 부르면 서버 컴포넌트 나무가 다시 그려지면서 이 양식이 통째로
  // 「제출함」 화면으로 바뀐다. 그 사이에 result 가 화면에서 잠깐 사라진다.
  // 실제로 배포 앱에서 제출 5초 뒤에 세어 보니 result 가 0개였다가
  // 조금 뒤에 1개가 되었다. 채점 프로그램이 그 틈에 읽으면 ③이 실패한다.
  // (공고 3.1.1항 ③: 「응시하고 제출하면 result 에 「제출」이 나옴」)
  //
  // 부를 필요도 없다. 이 앱은 app/layout.tsx 에서 force-dynamic 이라
  // 모든 화면이 요청마다 새로 그려진다. 대회 화면도 다음에 들어갈 때 최신이다.

  const sec = elapsedSec(startedAt, now);

  // 공고 2.6.6항: 지각은 「지각」으로, 제출은 「제출」로 시작한다.
  return late
    ? { result: `지각 — 제한 시간 300초가 지난 뒤(${sec}초) 제출해 0점입니다.` }
    : { result: `제출 — ${sec}초 걸렸습니다. 점수는 내 답안에서 봅니다.` };
}

/**
 * 화면을 벗어난 횟수 기록 (공고 2.2절 8번).
 * 막지 않고 기록만 한다. 점수에 영향을 주지 않는다.
 */
export async function recordLeave(contestId: string): Promise<number | null> {
  if (!UUID.test(contestId)) return null;

  const { userId } = await getCurrentProfile();
  if (!userId) return null;

  const admin = createAdminClient();
  const { data } = await admin
    .from("qz_attempts")
    .select("id, leave_count, submitted_at")
    .eq("contest_id", contestId)
    .eq("player_id", userId)
    .maybeSingle<{ id: string; leave_count: number; submitted_at: string | null }>();

  // 제출한 뒤에는 세지 않는다. 응시 중의 횟수이기 때문이다.
  if (!data || data.submitted_at) return data?.leave_count ?? null;

  const next = (data.leave_count ?? 0) + 1;
  await admin.from("qz_attempts").update({ leave_count: next }).eq("id", data.id);
  return next;
}
