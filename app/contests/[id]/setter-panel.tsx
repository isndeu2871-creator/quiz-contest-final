"use client";

import { useActionState, useState } from "react";

import {
  aiDraft,
  approveQuestion,
  saveQuestion,
  saveSource,
} from "@/app/actions/questions";
import { emptyFormState } from "@/lib/form-state";

// 출제자가 보는 대회 화면 (공고 2.6.1항: 문항 넣기 칸과 승인 단추는 대회 화면에 둔다).
//
// result 를 왜 한 덩어리로 묶는가 —
// 양식이 셋(자료 저장, 문항 저장, 승인)인데 각각 result 를 띄우면 한 화면에
// data-testid="result" 가 여러 개 동시에 보일 수 있다. 채점 프로그램이 어느
// 것을 읽을지 모호해진다. 그래서 마지막으로 누른 양식의 result 하나만 보인다.
//
// 승인 단추를 왜 양식 하나에 모으는가 —
// 초안마다 단추가 1개 있어야 하는데(공고 2.6.5항), 양식을 초안마다 따로 두면
// 상태도 초안 수만큼 생긴다. 단추에 name="questionId" 를 달아 양식 하나로
// 처리하면 result 도 하나다. 본문 글과 단추는 여전히 같은 카드 안에 있다
// (공고 2.6.10항 2026-12-04 보완).

export type Draft = {
  id: string;
  body: string;
  choices: string[];
  correct_choice: number;
  criterion: string | null;
  evidence: string | null;
  evidence_source: string | null;
};

type Props = {
  contestId: string;
  sourceText: string | null;
  drafts: Draft[];
  approved: Draft[];
  /** 공고 2.2절 3번: 시작 시각이 지나면 고칠 수 없다. */
  locked: boolean;
};

const box =
  "rounded border border-black/20 px-2 py-1 dark:border-white/25 dark:bg-transparent";
const btn =
  "rounded bg-black px-3 py-1.5 text-sm text-white disabled:opacity-50 dark:bg-white dark:text-black";

export default function SetterPanel({
  contestId,
  sourceText,
  drafts,
  approved,
  locked,
}: Props) {
  const [sourceState, sourceAction, sourcePending] = useActionState(
    saveSource,
    emptyFormState,
  );
  const [questionState, questionAction, questionPending] = useActionState(
    saveQuestion,
    emptyFormState,
  );
  const [approveState, approveAction, approvePending] = useActionState(
    approveQuestion,
    emptyFormState,
  );
  // 공고 2.6.4항 ai-draft. 자료 양식과 같은 양식을 쓰되 formAction 으로 갈라진다.
  // 그래야 source-save 를 누르지 않고 ai-draft 를 눌러도 방금 붙여 넣은 자료가
  // 함께 올라간다 (공고 2.5절 1번: 「붙여 넣으면」).
  const [aiState, aiAction, aiPending] = useActionState(aiDraft, emptyFormState);

  // 마지막으로 누른 양식. 그 양식의 result 하나만 보인다.
  const [active, setActive] = useState<
    "source" | "ai" | "question" | "approve" | null
  >(null);

  function Result({ which, text }: { which: string; text: string }) {
    if (active !== which || !text) return null;
    return (
      <p data-testid="result" className="mt-2 text-sm font-medium">
        {text}
      </p>
    );
  }

  if (locked) {
    // 공고 2.2절 3번: 시작 시각이 지나면 출제자도 문항·정답·시각을 고칠 수 없고
    // 추가·삭제·승인·승인취소도 할 수 없다.
    // 공고 2.4절이 인정하는 3가지 방식 중 「단추를 숨김」을 쓴다.
    // 화면만이 아니라 서버(guardSetterEdit)와 DB 트리거도 같은 것을 막는다.
    return (
      <section className="mt-8 rounded-lg border border-black/15 p-4 dark:border-white/20">
        <h2 className="text-lg font-semibold">출제자 화면</h2>
        <p className="mt-2 text-sm text-black/70 dark:text-white/70">
          시작 시각이 지나 문항·정답·시각을 고칠 수 없습니다. 문항 추가·삭제·승인·승인
          취소도 할 수 없습니다. (공고 2.2절 3번)
        </p>
        <p className="mt-3 text-sm">
          승인한 문항 {approved.length}개 · 승인하지 않은 초안 {drafts.length}개
        </p>
      </section>
    );
  }

  return (
    <div className="mt-8 grid gap-8">
      {/* 대회 자료 — 공고 2.6.4항 source-text / source-save */}
      <section className="rounded-lg border border-black/15 p-4 dark:border-white/20">
        <h2 className="text-lg font-semibold">대회 자료</h2>
        <p className="mt-1 text-xs text-black/60 dark:text-white/60">
          근거 문장은 이 자료에 그대로 들어 있어야 승인됩니다. (공고 2.5절 3번)
        </p>
        <form action={sourceAction} className="mt-3 grid gap-2">
          <input type="hidden" name="contestId" value={contestId} />
          <textarea
            data-testid="source-text"
            name="source"
            rows={6}
            defaultValue={sourceText ?? ""}
            className={box}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              data-testid="source-save"
              type="submit"
              onClick={() => setActive("source")}
              disabled={sourcePending || aiPending}
              className={btn}
            >
              {sourcePending ? "저장 중…" : "자료 저장"}
            </button>
            {/* 공고 2.6.4항 ai-draft: 누르면 source-text 의 자료로 초안을 만든다. */}
            <button
              data-testid="ai-draft"
              type="submit"
              formAction={aiAction}
              onClick={() => setActive("ai")}
              disabled={sourcePending || aiPending}
              className={btn}
            >
              {aiPending ? "AI 초안 만드는 중…" : "AI 초안 만들기"}
            </button>
          </div>
          <p className="text-xs text-black/60 dark:text-white/60">
            AI 초안이 실패하면 아래 「문항 넣기」 칸에 손으로 넣어 등록할 수 있습니다.
            AI 가 만든 초안도 승인하려면 공고 2.5절 3번의 네 조건을 지켜야 합니다.
            (공고 2.5절 2번)
          </p>
          <Result which="source" text={sourceState.result} />
          <Result which="ai" text={aiState.result} />
        </form>
      </section>

      {/* 문항 넣기 — 공고 2.6.4항, 2.6.5항 */}
      <section className="rounded-lg border border-black/15 p-4 dark:border-white/20">
        <h2 className="text-lg font-semibold">문항 넣기</h2>
        <p className="mt-1 text-xs text-black/60 dark:text-white/60">
          저장하면 초안이 됩니다. 초안은 승인해야 대회에 쓰입니다. (공고 2.2절 2번)
        </p>
        <form
          action={questionAction}
          onSubmit={() => setActive("question")}
          className="mt-3 grid gap-3"
        >
          <input type="hidden" name="contestId" value={contestId} />

          <label className="grid gap-1 text-sm">
            <span className="font-medium">본문</span>
            <textarea data-testid="question-body" name="body" rows={2} className={box} />
          </label>

          {[1, 2, 3, 4].map((n) => (
            <label key={n} className="grid gap-1 text-sm">
              <span className="font-medium">선택지 {n}</span>
              <input
                data-testid={`question-choice-${n}`}
                name={`choice${n}`}
                type="text"
                className={box}
              />
            </label>
          ))}

          <label className="grid gap-1 text-sm">
            <span className="font-medium">정답 (선택지 번호 1~4)</span>
            <input
              data-testid="question-correct"
              name="correct"
              type="number"
              min={1}
              max={4}
              step={1}
              className={box}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span className="font-medium">판단 기준</span>
            <input
              data-testid="question-criterion"
              name="criterion"
              type="text"
              className={box}
            />
            <span className="text-xs text-black/60 dark:text-white/60">
              본문에 「가장·최초·최고·제일·최대·최소」가 있으면 반드시 적어야 합니다.
            </span>
          </label>

          <label className="grid gap-1 text-sm">
            <span className="font-medium">근거 문장</span>
            <textarea
              data-testid="question-evidence"
              name="evidence"
              rows={2}
              className={box}
            />
          </label>

          <label className="grid gap-1 text-sm">
            <span className="font-medium">근거의 출처</span>
            <input
              data-testid="question-evidence-source"
              name="evidenceSource"
              type="text"
              className={box}
            />
          </label>

          <div>
            <button
              data-testid="question-save"
              type="submit"
              disabled={questionPending}
              className={btn}
            >
              {questionPending ? "저장 중…" : "문항 저장"}
            </button>
          </div>
          <Result which="question" text={questionState.result} />
        </form>
      </section>

      {/* 초안 목록과 승인 — 공고 2.6.5항, 2.6.10항 */}
      <section className="rounded-lg border border-black/15 p-4 dark:border-white/20">
        <h2 className="text-lg font-semibold">초안 ({drafts.length}개)</h2>

        {drafts.length === 0 ? (
          <p className="mt-2 text-sm text-black/70 dark:text-white/70">
            아직 초안이 없습니다.
          </p>
        ) : (
          <form action={approveAction} onSubmit={() => setActive("approve")}>
            <input type="hidden" name="contestId" value={contestId} />
            <ul className="mt-3 grid gap-3">
              {drafts.map((q) => (
                // 카드 1개 = 초안 1개. 본문 글과 question-approve 가 같은 카드 안에 있고,
                // 이 카드에 다른 초안의 본문은 없다. (공고 2.6.10항, 2026-12-04 보완)
                <li
                  key={q.id}
                  className="rounded border border-black/15 p-3 dark:border-white/20"
                >
                  {/* 본문은 글자로 보인다. 입력 칸의 값으로만 두지 않는다. */}
                  <p className="text-sm font-medium">{q.body}</p>
                  <ol className="mt-1 list-decimal pl-5 text-sm text-black/70 dark:text-white/70">
                    {q.choices.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ol>
                  <p className="mt-1 text-xs text-black/60 dark:text-white/60">
                    정답 {q.correct_choice} · 판단 기준 {q.criterion || "없음"} · 출처{" "}
                    {q.evidence_source || "없음"}
                  </p>
                  <div className="mt-2">
                    <button
                      data-testid="question-approve"
                      type="submit"
                      name="questionId"
                      value={q.id}
                      disabled={approvePending}
                      className={btn}
                    >
                      승인
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <Result which="approve" text={approveState.result} />
          </form>
        )}
      </section>

      {/* 승인한 문항 — question-approve 를 두지 않는다 (공고 2.6.5항) */}
      <section className="rounded-lg border border-black/15 p-4 dark:border-white/20">
        <h2 className="text-lg font-semibold">승인한 문항 ({approved.length}개)</h2>
        <p className="mt-1 text-xs text-black/60 dark:text-white/60">
          응시를 시작하려면 승인한 문항이 5개 이상 20개 이하여야 합니다. (공고 2.2절 3번)
        </p>
        {approved.length === 0 ? (
          <p className="mt-2 text-sm text-black/70 dark:text-white/70">
            아직 승인한 문항이 없습니다.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {approved.map((q) => (
              <li
                key={q.id}
                className="rounded border border-black/15 p-3 text-sm dark:border-white/20"
              >
                <p className="font-medium">{q.body}</p>
                <p className="mt-1 text-xs text-black/60 dark:text-white/60">
                  정답 {q.correct_choice}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
