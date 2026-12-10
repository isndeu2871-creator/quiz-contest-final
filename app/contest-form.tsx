"use client";

import { useActionState } from "react";

import { createContest } from "@/app/actions/contests";
import { emptyContestFormState } from "@/lib/contest-form-state";

// 대회 개최 칸 (공고 2.6.3항).
//   contest-title / contest-starts / contest-ends / contest-save
//
// 시각 칸은 datetime-local 이다. 공고 2.6.10항이 이 칸에 넣는 값을
// "2026-12-15T09:00" 형식이라고 정했고, 서버가 그 값을 한국 시각으로 읽는다.

export default function ContestForm() {
  const [state, formAction, pending] = useActionState(
    createContest,
    emptyContestFormState,
  );

  return (
    <form action={formAction} className="mt-4 grid gap-3">
      <label className="grid gap-1 text-sm">
        <span className="font-medium">대회 이름</span>
        <input
          data-testid="contest-title"
          name="title"
          type="text"
          required
          className="rounded border border-black/20 px-2 py-1 dark:border-white/25 dark:bg-transparent"
        />
      </label>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">시작 시각 (한국 시각)</span>
        <input
          data-testid="contest-starts"
          name="starts"
          type="datetime-local"
          required
          className="rounded border border-black/20 px-2 py-1 dark:border-white/25 dark:bg-transparent"
        />
      </label>

      <label className="grid gap-1 text-sm">
        <span className="font-medium">종료 시각 (한국 시각)</span>
        <input
          data-testid="contest-ends"
          name="ends"
          type="datetime-local"
          required
          className="rounded border border-black/20 px-2 py-1 dark:border-white/25 dark:bg-transparent"
        />
      </label>

      <p className="text-xs text-black/60 dark:text-white/60">
        대회 길이는 6분 이상 24시간 이하여야 합니다. (공고 2.2절 3번)
      </p>

      <div>
        <button
          data-testid="contest-save"
          type="submit"
          disabled={pending}
          className="rounded bg-black px-4 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
        >
          {pending ? "저장 중…" : "저장"}
        </button>
      </div>

      {state.result ? (
        <p
          data-testid="result"
          className="text-sm text-red-700 dark:text-red-400"
        >
          {state.result}
        </p>
      ) : null}
    </form>
  );
}
