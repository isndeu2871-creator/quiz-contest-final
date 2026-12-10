// 초안 승인 규칙 (공고 2.5절 3번).
//
// 「앱은 아래 네 가지 조건을 지키지 않는 초안을 승인할 수 없게 해야 함」
//   가. 최상급 표현이 든 문항은 판단 기준(question-criterion)을 적어야 한다.
//       최상급 표현: 「가장」, 「최초」, 「최고」, 「제일」, 「최대」, 「최소」
//   나. 모든 문항은 출제자가 준 자료에서 그대로 따온 근거 문장
//       (question-evidence)을 가져야 하며, 그 문장이 자료에 없으면 승인할 수 없다.
//   다. 모든 문항은 근거의 출처(question-evidence-source)를 채워야 한다.
//   라. 선택지 4개는 서로 달라야 한다.
//
// 대상은 손으로 넣은 것이든 AI 가 만든 것이든 모든 초안이다 (공고 2.5절 3번).
//
// 화면이 아니라 여기서 판정한다. 서버 동작과 시험이 같은 함수를 쓴다.

export const SUPERLATIVES = ["가장", "최초", "최고", "제일", "최대", "최소"] as const;

export type QuestionDraft = {
  body: string;
  choices: string[];
  criterion: string | null;
  evidence: string | null;
  evidenceSource: string | null;
};

/** 빈칸의 모양 차이로 판정이 갈리지 않게 공백을 한 칸으로 모은다. */
function norm(s: string | null | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

/** 본문에 들어 있는 최상급 표현. 없으면 빈 배열. */
export function foundSuperlatives(body: string): string[] {
  const b = body ?? "";
  return SUPERLATIVES.filter((w) => b.includes(w));
}

/**
 * 승인을 막아야 하는 까닭을 모두 돌려준다. 빈 배열이면 승인할 수 있다.
 * sourceText 는 그 대회의 자료(qz_contests.source_text).
 */
export function approvalErrors(
  q: QuestionDraft,
  sourceText: string | null,
): string[] {
  const errors: string[] = [];

  // 가. 최상급 표현 → 판단 기준
  const sup = foundSuperlatives(q.body);
  if (sup.length > 0 && !norm(q.criterion)) {
    errors.push(
      `본문에 최상급 표현(${sup.join(", ")})이 있으므로 판단 기준을 적어야 합니다.`,
    );
  }

  // 나. 근거 문장이 자료에 그대로 있어야 함
  const evidence = norm(q.evidence);
  const source = norm(sourceText);
  if (!evidence) {
    errors.push("근거 문장이 비었습니다.");
  } else if (!source) {
    errors.push("대회 자료가 비어 있어 근거 문장을 확인할 수 없습니다.");
  } else if (!source.includes(evidence)) {
    errors.push("근거 문장이 대회 자료에 그대로 들어 있지 않습니다.");
  }

  // 다. 근거의 출처
  if (!norm(q.evidenceSource)) {
    errors.push("근거의 출처가 비었습니다.");
  }

  // 라. 선택지 4개가 서로 다름
  const choices = (q.choices ?? []).map(norm);
  if (choices.length !== 4) {
    errors.push("선택지는 4개여야 합니다.");
  } else if (choices.some((c) => !c)) {
    errors.push("빈 선택지가 있습니다.");
  } else if (new Set(choices).size !== 4) {
    errors.push("선택지 4개는 서로 달라야 합니다.");
  }

  return errors;
}
