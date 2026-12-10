"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { recordLeave, submitAnswers } from "@/app/actions/attempts";
import { emptyFormState } from "@/lib/form-state";

// 응시 화면의 양식 (공고 2.6.6항).
//   attempt-question : 문항마다 1개, 보이는 순서대로
//   answer-choice    : 그 문항의 attempt-question 요소 "안에" 둔다 (12/04 보완)
//   submit-answers   : 제출 단추
//   result           : 제출/지각 결과
//
// 공고 2.6.1항(12/04 보완): 문항 전체를 1개 화면에 보여 준다.
// 「다음」 단추로 1개씩 넘기지 않는다.

export type AttemptQuestion = {
  id: string;
  body: string;
  /** 보이는 차례대로. number 는 섞기 전 선택지 번호 1~4 (공고 2.7.3항). */
  shownChoices: { number: number; text: string }[];
};

type Props = {
  contestId: string;
  questions: AttemptQuestion[];
  initialLeaveCount: number;
  /** 서버가 계산한, 이 화면을 그릴 때의 남은 초. 음수면 제한 시간이 지난 것이다. */
  remainingSecAtRender: number;
};

export default function AttemptForm({
  contestId,
  questions,
  initialLeaveCount,
  remainingSecAtRender,
}: Props) {
  const [state, formAction, pending] = useActionState(
    submitAnswers,
    emptyFormState,
  );

  const [leaveCount, setLeaveCount] = useState(initialLeaveCount);
  const away = useRef(false);

  // 공고 2.2절 8번: 화면을 벗어난 횟수를 기록만 한다. 막지 않고, 점수와 무관하다.
  useEffect(() => {
    function onAway() {
      if (away.current) return; // 같은 이탈을 두 번 세지 않는다
      away.current = true;
      setLeaveCount((n) => n + 1);
      void recordLeave(contestId).then((n) => {
        if (typeof n === "number") setLeaveCount(n);
      });
    }
    function onBack() {
      away.current = false;
    }
    function onVisibility() {
      if (document.visibilityState === "hidden") onAway();
      else onBack();
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onAway);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onAway);
      window.removeEventListener("focus", onBack);
    };
  }, [contestId]);

  // 남은 시간 표시. 판정은 서버가 하므로 이것은 안내일 뿐이다.
  const [remaining, setRemaining] = useState(remainingSecAtRender);
  useEffect(() => {
    const t = setInterval(() => setRemaining((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, []);

  const overdue = remaining < 0;

  return (
    <div className="mt-6">
      <div className="rounded border border-black/15 p-3 text-sm dark:border-white/20">
        <p>
          {overdue ? (
            <strong>
              제한 시간 300초가 지났습니다. 지금 제출하면 지각 제출로 기록되고 0점입니다.
            </strong>
          ) : (
            <>
              남은 시간 약 <strong>{Math.max(0, remaining)}초</strong> (판정은 서버 시각으로 합니다)
            </>
          )}
        </p>
        {/* 공고 2.2절 8번: 응시자에게는 자기 이탈 횟수를 보여 준다.
            leave-count 표지는 공고 2.6.6항이 「출제자 화면의 응시 목록」으로
            위치를 정했으므로 여기에는 붙이지 않는다. */}
        <p className="mt-1 text-black/70 dark:text-white/70">
          응시 화면을 {leaveCount}번 벗어났습니다. 이 횟수는 출제자에게 보입니다.
        </p>
      </div>

      <form action={formAction} onSubmit={() => undefined} className="mt-6 grid gap-5">
        <input type="hidden" name="contestId" value={contestId} />

        {questions.map((q, qi) => (
          // 선택지는 그 문항의 attempt-question 요소 안에 있다 (공고 2.6.6항 12/04 보완).
          <fieldset
            key={q.id}
            data-testid="attempt-question"
            className="rounded border border-black/15 p-3 dark:border-white/20"
          >
            <legend className="px-1 text-sm font-medium">
              {qi + 1}. {q.body}
            </legend>
            <div className="mt-2 grid gap-1">
              {q.shownChoices.map((c) => (
                <label key={c.number} className="flex items-center gap-2 text-sm">
                  <input
                    data-testid="answer-choice"
                    type="radio"
                    name={`answer:${q.id}`}
                    value={c.number}
                  />
                  <span>{c.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <div>
          <button
            data-testid="submit-answers"
            type="submit"
            disabled={pending}
            className="rounded bg-black px-4 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {pending ? "제출 중…" : "답안 제출"}
          </button>
        </div>

        {state.result ? (
          <p data-testid="result" className="text-sm font-medium">
            {state.result}
          </p>
        ) : null}
      </form>
    </div>
  );
}
