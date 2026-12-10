"use client";

import Link from "next/link";
import { useActionState } from "react";

import { startAttempt } from "@/app/actions/attempts";
import { emptyFormState } from "@/lib/form-state";

// 응시자가 보는 대회 화면 (공고 2.6.1항: 응시 시작 단추는 대회 화면에 둔다).
//
// 공고 2.6.6항: start-attempt 는 "새 응시를 시작하는 단추"에만 붙인다.
//   이미 시작한 응시를 이어 푸는 단추에는 붙이지 말아야 한다.
//   → 이어 풀기는 그냥 링크이고 표지를 붙이지 않는다.

type Props = {
  contestId: string;
  /** 이미 응시를 시작했는가 (공고 2.2절 4번: 한 대회에 한 번만) */
  hasAttempt: boolean;
  /** 그 응시를 이미 제출했는가 */
  submitted: boolean;
};

export default function PlayerPanel({ contestId, hasAttempt, submitted }: Props) {
  const [state, formAction, pending] = useActionState(startAttempt, emptyFormState);

  if (hasAttempt) {
    return (
      <section className="mt-8 rounded-lg border border-black/15 p-4 dark:border-white/20">
        <h2 className="text-lg font-semibold">내 응시</h2>
        {submitted ? (
          <p className="mt-2 text-sm">
            이미 제출했습니다. 답안은 고칠 수 없습니다. (공고 2.2절 4번){" "}
            <Link
              href={`/contests/${contestId}/attempt`}
              className="underline underline-offset-2"
            >
              제출 결과 보기
            </Link>
          </p>
        ) : (
          <p className="mt-2 text-sm">
            이미 응시를 시작했습니다. 새 응시가 아니라 같은 응시를 이어 풉니다.{" "}
            {/* 이어 풀기 단추에는 start-attempt 를 붙이지 않는다 (공고 2.6.6항) */}
            <Link
              href={`/contests/${contestId}/attempt`}
              className="underline underline-offset-2"
            >
              이어 풀기
            </Link>
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="mt-8 rounded-lg border border-black/15 p-4 dark:border-white/20">
      <h2 className="text-lg font-semibold">응시</h2>
      <p className="mt-1 text-xs text-black/60 dark:text-white/60">
        한 대회에 한 번만 응시할 수 있습니다. 시작하면 제한 시간 5분이 흐릅니다.
        (공고 2.2절 4번·5번)
      </p>
      <form action={formAction} className="mt-3">
        <input type="hidden" name="contestId" value={contestId} />
        <button
          data-testid="start-attempt"
          type="submit"
          disabled={pending}
          className="rounded bg-black px-4 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {pending ? "시작 중…" : "응시 시작"}
        </button>
        {state.result ? (
          <p data-testid="result" className="mt-2 text-sm font-medium">
            {state.result}
          </p>
        ) : null}
      </form>
    </section>
  );
}
