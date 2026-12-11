// AI 문항 초안의 순수 로직 (공고 2.5절 1번).
//
// 여기에는 네트워크 호출이 없다. 프롬프트를 만들고, 모델이 돌려준 글을
// 문항 초안으로 바꾸는 일만 한다. 그래야 시험할 수 있다.
// 실제 호출은 lib/ai/openrouter.ts 가 한다.
//
// 공고 2.5절 3번의 네 조건은 여기서 「막지」 않는다. 그 조건은 승인을 막는
// 것이고(lib/approval.ts), 초안을 만드는 일 자체는 막지 않는다.
// 다만 승인할 수 있는 초안이 나오도록 아래 두 가지를 돕는다.
//   - 모델에게 근거 문장을 자료에서 그대로 베끼라고 시킨다.
//   - 그래도 그대로가 아니면, 자료에서 가장 가까운 문장으로 바꾼다.

export type AiDraft = {
  body: string;
  choices: string[];
  correct: number;
  criterion: string;
  evidence: string;
  evidenceSource: string;
};

/** 빈칸의 모양 차이로 판정이 갈리지 않게 공백을 한 칸으로 모은다. */
function norm(s: unknown): string {
  return String(s ?? "").replace(/\s+/g, " ").trim();
}

export function buildPrompt(sourceText: string, howMany: number): string {
  return [
    "너는 객관식 퀴즈 문항을 만드는 도구다. 아래 <자료> 안의 내용만 근거로 삼는다.",
    "자료에 없는 사실을 지어내지 마라.",
    "",
    `문항을 ${howMany}개 만들어라. 각 문항은 선택지가 정확히 4개이고, 정답은 1개다.`,
    "",
    "반드시 지킬 것:",
    "1. evidence 는 <자료> 안에 있는 문장을 **글자 그대로** 베낀 것이어야 한다.",
    "   요약하거나 고쳐 쓰지 마라. 자료에 없는 문장을 쓰면 안 된다.",
    "2. body 에 「가장·최초·최고·제일·최대·최소」가 들어가면,",
    "   criterion 에 무엇으로 잰 것인지와 언제 기준인지를 적어라.",
    "   그런 말이 없으면 criterion 은 빈 문자열로 둔다.",
    "3. evidence_source 에 그 근거를 어디서 가져왔는지 적어라. 자료에 출처가",
    "   적혀 있으면 그것을, 없으면 「대회 자료」라고 적어라.",
    "4. 선택지 4개는 서로 완전히 달라야 한다.",
    "5. correct 는 정답인 선택지의 번호(1~4)다.",
    "",
    "설명이나 인사말 없이 아래 모양의 JSON 하나만 출력하라.",
    '{"questions":[{"body":"","choices":["","","",""],"correct":1,"criterion":"","evidence":"","evidence_source":""}]}',
    "",
    "<자료>",
    sourceText,
    "</자료>",
  ].join("\n");
}

/**
 * 코드 울타리와 앞뒤 군더더기를 걷어내고 JSON 몸통만 남긴다.
 *
 * 객체 `{...}` 와 배열 `[...]` 을 모두 받는다.
 * 처음에는 `{` 만 찾았는데, 모델이 `[{...}]` 로 답하면 첫 `{` 부터 마지막 `}`
 * 까지를 잘라 내어 객체 하나로 읽어 버렸다. 그러면 초안이 0개가 된다.
 * tests/ai-draft.test.mjs 의 「questions 없이 배열만 보내도 읽는다」가 잡았다.
 * 고치기 전 판: 커밋 80ba9c4
 */
export function extractJson(reply: string): string | null {
  const t = String(reply ?? "").trim();
  if (!t) return null;
  const fenced = t.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1].trim() : t;

  const obj = body.indexOf("{");
  const arr = body.indexOf("[");

  // 먼저 나오는 쪽을 몸통의 시작으로 본다.
  let start: number;
  let closer: string;
  if (arr >= 0 && (obj < 0 || arr < obj)) {
    start = arr;
    closer = "]";
  } else if (obj >= 0) {
    start = obj;
    closer = "}";
  } else {
    return null;
  }

  const end = body.lastIndexOf(closer);
  if (end <= start) return null;
  return body.slice(start, end + 1);
}

/** 자료를 문장으로 쪼갠다. */
export function sentences(sourceText: string): string[] {
  return String(sourceText ?? "")
    .split(/(?<=[.!?。])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 5);
}

/**
 * 근거 문장이 자료에 그대로 없으면, 자료에서 가장 많이 겹치는 문장으로 바꾼다.
 * 겹치는 문장이 하나도 없으면 빈 문자열을 돌려준다(그러면 승인이 막힌다).
 */
export function anchorEvidence(evidence: string, sourceText: string): string {
  const e = norm(evidence);
  const src = norm(sourceText);
  if (e && src.includes(e)) return e;

  const want = new Set(e.split(" ").filter((w) => w.length >= 2));
  if (want.size === 0) return "";

  let best = "";
  let bestScore = 0;
  for (const raw of sentences(sourceText)) {
    const s = norm(raw);
    if (!s || !src.includes(s)) continue;
    let score = 0;
    for (const w of want) if (s.includes(w)) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return bestScore > 0 ? best : "";
}

/**
 * 모델의 답을 초안 목록으로 바꾼다.
 * 모양이 어긋난 문항은 버린다. 하나도 못 건지면 빈 배열이다.
 */
export function parseDrafts(reply: string, sourceText: string): AiDraft[] {
  const json = extractJson(reply);
  if (!json) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return [];
  }

  const list = Array.isArray(parsed)
    ? parsed
    : (parsed as { questions?: unknown })?.questions;
  if (!Array.isArray(list)) return [];

  const out: AiDraft[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== "object") continue;
    const q = raw as Record<string, unknown>;

    const body = norm(q.body);
    if (!body) continue;

    const choices = Array.isArray(q.choices) ? q.choices.map(norm) : [];
    if (choices.length !== 4 || choices.some((c) => !c)) continue;

    const correct = Number(q.correct);
    if (!Number.isInteger(correct) || correct < 1 || correct > 4) continue;

    out.push({
      body,
      choices,
      correct,
      criterion: norm(q.criterion),
      evidence: anchorEvidence(String(q.evidence ?? ""), sourceText),
      evidenceSource: norm(q.evidence_source) || "대회 자료",
    });
  }
  return out;
}
