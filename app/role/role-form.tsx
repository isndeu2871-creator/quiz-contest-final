"use client";

import { useActionState } from "react";

import { chooseRole } from "@/app/actions/profile";
import { emptyFormState } from "@/lib/form-state";

export default function RoleForm({ suggestedName }: { suggestedName: string }) {
  const [state, formAction, pending] = useActionState(chooseRole, emptyFormState);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm">다른 사람에게 보일 이름</span>
        <input
          name="displayName"
          defaultValue={suggestedName}
          maxLength={30}
          required
          className="rounded border border-black/20 px-3 py-2 dark:border-white/25"
        />
        <span className="text-xs text-black/60 dark:text-white/60">
          순위표에 이 이름이 보입니다. 이메일은 보이지 않습니다. (공고 2.3절 4번)
        </span>
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm">역할</legend>

        <label className="flex items-start gap-2 rounded-md border border-black/15 p-3 dark:border-white/20">
          <input type="radio" name="role" value="player" defaultChecked className="mt-1" />
          <span className="text-sm">
            <strong>응시자</strong> (player)
            <br />
            <span className="text-black/60 dark:text-white/60">
              대회에 응시하고 답안을 냅니다. 대회를 개최할 수는 없습니다.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-2 rounded-md border border-black/15 p-3 dark:border-white/20">
          <input type="radio" name="role" value="setter" className="mt-1" />
          <span className="text-sm">
            <strong>출제자</strong> (setter)
            <br />
            <span className="text-black/60 dark:text-white/60">
              대회를 열고 문항을 넣어 승인합니다. 응시는 할 수 없습니다.
            </span>
          </span>
        </label>
      </fieldset>

      <p className="rounded-md bg-black/5 p-3 text-sm dark:bg-white/10">
        역할은 <strong>한 번 정하면 바꿀 수 없습니다.</strong> (공고 2.1절)
      </p>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
      >
        {pending ? "저장 중" : "이 역할로 정하기"}
      </button>

      {state.result ? (
        <p data-testid="result" className="text-sm font-medium">
          {state.result}
        </p>
      ) : null}
    </form>
  );
}
