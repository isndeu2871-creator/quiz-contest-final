"use server";

import { revalidatePath } from "next/cache";

import { approvalErrors } from "@/lib/approval";
import { guardSetterEdit } from "@/lib/auth/contest-guard";
import { requestDrafts } from "@/lib/ai/openrouter";
import { blocked, failed, type FormState } from "@/lib/form-state";
import { createAdminClient } from "@/lib/supabase/admin";

// 문항 넣기와 승인 (공고 3.1.1항 기본 기능 ②).
//
// 이 파일은 "use server" 다. async 함수 말고는 아무것도 내보내지 않는다.
// (tests/use-server-exports.test.mjs 가 이것을 지킨다.)
//
// 모든 동작이 guardSetterEdit 를 먼저 거친다. 거기서 아래를 검사한다.
//   - 로그인 여부
//   - 역할이 setter 인지 (공고 2.2절 1번)
//   - 자기가 개최한 대회인지 (공고 2.2절 1번)
//   - 시작 시각이 아직 지나지 않았는지 (공고 2.2절 3번)

/** 대회의 자료 저장 (공고 2.6.4항 source-text / source-save, 2.5절 4번) */
export async function saveSource(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const contestId = formData.get("contestId");
  const guard = await guardSetterEdit(contestId);
  if (!guard.ok) return blocked(guard.why);

  const sourceText = String(formData.get("source") ?? "");

  const admin = createAdminClient();
  const { error } = await admin
    .from("qz_contests")
    .update({ source_text: sourceText, source_saved_at: new Date().toISOString() })
    .eq("id", guard.contest.id);

  if (error) return blocked(`자료를 저장하지 못했습니다. (${error.message})`);

  revalidatePath(`/contests/${guard.contest.id}`);
  return { result: "자료를 저장했습니다." };
}

/**
 * 문항 저장. 저장하면 초안이 된다 (공고 2.6.4항 question-save).
 *
 * 공고 2.5절 3번의 네 조건은 여기서 막지 않는다. 그 조건은 「승인」을 막는
 * 것이고, 저장 자체는 초안을 만드는 일이기 때문이다 (공고 2.2절 2번:
 * 「모두 초안으로 시작하고, 승인 과정을 거쳐야 함」).
 * 자료를 함께 저장하므로 공고 2.6.10항의 source-save 없는 경우도 받는다.
 */
export async function saveQuestion(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const contestId = formData.get("contestId");
  const guard = await guardSetterEdit(contestId);
  if (!guard.ok) return blocked(guard.why);

  const body = String(formData.get("body") ?? "").trim();
  if (!body) return blocked("문항 본문이 비었습니다.");

  const choices = [1, 2, 3, 4].map((n) =>
    String(formData.get(`choice${n}`) ?? "").trim(),
  );
  if (choices.some((c) => !c)) return blocked("선택지 4개를 모두 채워야 합니다.");

  // 공고 2.7.3항: correct_choice 는 섞기 전 순서의 1~4
  const correct = Number(String(formData.get("correct") ?? "").trim());
  if (!Number.isInteger(correct) || correct < 1 || correct > 4) {
    return blocked("정답은 1~4 중 하나여야 합니다.");
  }

  // 자료 칸이 함께 올라오면 같이 저장한다 (공고 2.6.10항).
  const source = formData.get("source");
  if (typeof source === "string" && source.trim()) {
    await createAdminClient()
      .from("qz_contests")
      .update({ source_text: source, source_saved_at: new Date().toISOString() })
      .eq("id", guard.contest.id);
  }

  const admin = createAdminClient();
  const { error } = await admin.from("qz_questions").insert({
    contest_id: guard.contest.id,
    body,
    choices,
    correct_choice: correct,
    approved: false, // 공고 2.2절 2번: 모든 문항은 초안으로 시작한다.
    criterion: String(formData.get("criterion") ?? "").trim() || null,
    evidence: String(formData.get("evidence") ?? "").trim() || null,
    evidence_source: String(formData.get("evidenceSource") ?? "").trim() || null,
    origin: "manual",
  });

  if (error) return blocked(`문항을 저장하지 못했습니다. (${error.message})`);

  revalidatePath(`/contests/${guard.contest.id}`);
  return { result: "초안을 저장했습니다." };
}

/** 초안 승인 (공고 2.6.5항 question-approve). 공고 2.5절 3번의 네 조건을 여기서 막는다. */
export async function approveQuestion(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const contestId = formData.get("contestId");
  const questionId = String(formData.get("questionId") ?? "");

  const guard = await guardSetterEdit(contestId);
  if (!guard.ok) return blocked(guard.why);

  const admin = createAdminClient();
  const { data: q } = await admin
    .from("qz_questions")
    .select("id, contest_id, body, choices, criterion, evidence, evidence_source, approved")
    .eq("id", questionId)
    .maybeSingle<{
      id: string;
      contest_id: string;
      body: string;
      choices: string[];
      criterion: string | null;
      evidence: string | null;
      evidence_source: string | null;
      approved: boolean;
    }>();

  if (!q) return blocked("문항을 찾을 수 없습니다.");
  // 주소를 바꿔 남의 대회 문항을 승인하려는 요청을 막는다.
  if (q.contest_id !== guard.contest.id) return blocked("이 대회의 문항이 아닙니다.");
  if (q.approved) return blocked("이미 승인한 문항입니다.");

  // 공고 2.5절 3번 — 네 가지 조건
  const errors = approvalErrors(
    {
      body: q.body,
      choices: Array.isArray(q.choices) ? q.choices.map(String) : [],
      criterion: q.criterion,
      evidence: q.evidence,
      evidenceSource: q.evidence_source,
    },
    guard.contest.source_text,
  );
  if (errors.length > 0) return blocked(errors.join(" / "));

  const { error } = await admin
    .from("qz_questions")
    .update({ approved: true, approved_at: new Date().toISOString() })
    .eq("id", q.id)
    .eq("contest_id", guard.contest.id)
    .eq("approved", false);

  if (error) return blocked(`승인하지 못했습니다. (${error.message})`);

  revalidatePath(`/contests/${guard.contest.id}`);
  return { result: "승인했습니다." };
}

/**
 * AI 문항 초안 만들기 (공고 2.5절 1번, 2.6.4항 `ai-draft`, 3.1.1항 기본 기능 ⑧).
 *
 * 공고 2.6.4항: 「누르면 source-text 의 자료로 초안을 만듦.
 *   실패하면 result 에 「실패」를 보여 주고, 손으로 넣는 칸을 안내함」
 *
 * 그래서 이 함수는 어떤 경우에도 예외를 던지지 않고 FormState 를 돌려준다.
 * 실패하면 failed() 를 쓴다 — result 의 첫 낱말이 「실패」가 된다(공고 2.6.6항).
 *
 * 왜 blocked() 가 아니라 failed() 인가 —
 * 「막힘」은 규칙이 금지한 동작을 막았다는 뜻이다(공고 2.4절). AI 호출이 안 된
 * 것은 금지된 동작이 아니라 실패다. 다만 로그인·역할·시작 시각 때문에 막는
 * 경우는 금지된 동작이므로 그대로 blocked() 를 쓴다.
 *
 * 만든 초안은 approved=false 로 넣는다. 공고 2.2절 2번에 따라 AI 가 만든
 * 문항도 초안으로 시작하고, 승인은 공고 2.5절 3번의 네 조건을 통과해야 한다.
 */
export async function aiDraft(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const contestId = formData.get("contestId");
  const guard = await guardSetterEdit(contestId);
  if (!guard.ok) return blocked(guard.why);

  const admin = createAdminClient();

  // 화면의 자료 칸에 적힌 글을 먼저 저장한다.
  // 공고 2.5절 1번은 「붙여 넣은 자료로」 초안을 만들라고 한다. source-save 를
  // 누르지 않고 ai-draft 를 눌러도 방금 붙여 넣은 글이 쓰이게 한다.
  const typed = String(formData.get("source") ?? "").trim();
  let sourceText = typed;
  if (typed) {
    await admin
      .from("qz_contests")
      .update({ source_text: typed, source_saved_at: new Date().toISOString() })
      .eq("id", guard.contest.id);
  } else {
    sourceText = String(guard.contest.source_text ?? "").trim();
  }

  const 손으로 = "아래 「문항 넣기」 칸에 손으로 넣어 등록할 수 있습니다.";

  if (!sourceText) {
    return failed(`대회 자료가 비어 있습니다. 자료를 붙여 넣고 다시 누르거나, ${손으로}`);
  }

  const result = await requestDrafts(sourceText);
  if (!result.ok) return failed(`${result.why} ${손으로}`);

  const rows = result.drafts.map((d) => ({
    contest_id: guard.contest.id,
    body: d.body,
    choices: d.choices,
    correct_choice: d.correct,
    approved: false, // 공고 2.2절 2번
    criterion: d.criterion || null,
    evidence: d.evidence || null,
    evidence_source: d.evidenceSource || null,
    origin: "ai",
  }));

  const { error } = await admin.from("qz_questions").insert(rows);
  if (error) return failed(`초안을 저장하지 못했습니다. (${error.message}) ${손으로}`);

  revalidatePath(`/contests/${guard.contest.id}`);
  return {
    result:
      `AI 초안 ${rows.length}개를 만들었습니다. ` +
      "내용과 근거를 확인한 뒤 승인하세요. 고칠 것이 있으면 손으로 넣는 칸을 쓰세요.",
  };
}
