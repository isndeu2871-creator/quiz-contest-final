// 응시 규칙 (공고 2.2절 4~8번).
//
// 여기 있는 것은 전부 순수 함수다. 서버 동작과 시험이 같은 함수를 쓴다.
// 시각 판정에 쓰는 값은 언제나 서버가 만든 것이다. 브라우저 시각은 쓰지 않는다.

/** 공고 2.2절 5번: 응시 제한 시간은 모든 응시자에게 공통으로 5분이다. */
export const ATTEMPT_LIMIT_SEC = 300;

/** 공고 2.2절 3번: 승인한 문항이 5개 이상 20개 이하일 때만 응시를 시작할 수 있다. */
export const MIN_APPROVED = 5;
export const MAX_APPROVED = 20;

/**
 * 공고 2.2절 6번: 문제 풀이에 걸린 시간은 submitted_at 에서 started_at 을 뺀 값이며,
 * 초 단위로 나타내고 소수점 아래는 버린다.
 */
export function elapsedSec(startedAt: Date, submittedAt: Date): number {
  return Math.floor((submittedAt.getTime() - startedAt.getTime()) / 1000);
}

/**
 * 공고 2.2절 5번: 제한 시간이 지난 뒤 제출한 답안은 지각 제출이고 0점이다.
 * 경계: 정확히 300초는 아직 지각이 아니다(「지난 뒤」이므로).
 */
export function isLate(startedAt: Date, submittedAt: Date): boolean {
  return elapsedSec(startedAt, submittedAt) > ATTEMPT_LIMIT_SEC;
}

/** 공고 2.2절 6번: 점수는 맞힌 문항 수다. 지각 제출은 0점이다. */
export function scoreOf(
  answers: Map<string, number>,
  correctByQuestion: Map<string, number>,
  late: boolean,
): number {
  if (late) return 0;
  let score = 0;
  for (const [questionId, correct] of correctByQuestion) {
    if (answers.get(questionId) === correct) score += 1;
  }
  return score;
}

/**
 * 치우치지 않게 섞는다 (Fisher–Yates).
 * 공고 2.2절 7번: 응시자마다 문항 순서와 문항별 선택지 순서를 섞어 보여 준다.
 * 원본 배열은 건드리지 않는다.
 */
export function shuffled<T>(items: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 선택지 4개의 보이는 순서. 값은 섞기 전 번호 1~4 다 (공고 2.7.3항). */
export function choicePermutation(rand: () => number = Math.random): number[] {
  return shuffled([1, 2, 3, 4], rand);
}

/**
 * 응시 하나의 섞기 정보를 만든다.
 *   questionOrder: 보이는 차례의 문항 id
 *   choiceOrder:   문항 id → 보이는 차례의 "섞기 전 선택지 번호"
 */
export function makeAttemptOrder(
  questionIds: readonly string[],
  rand: () => number = Math.random,
): { questionOrder: string[]; choiceOrder: Record<string, number[]> } {
  const questionOrder = shuffled(questionIds, rand);
  const choiceOrder: Record<string, number[]> = {};
  for (const id of questionIds) choiceOrder[id] = choicePermutation(rand);
  return { questionOrder, choiceOrder };
}

/** 응시를 시작할 수 있는지. 막아야 하면 까닭, 괜찮으면 null. */
export function startAttemptError(opts: {
  now: Date;
  startsAt: Date;
  endsAt: Date;
  approvedCount: number;
}): string | null {
  const t = opts.now.getTime();
  // 공고 2.2절 3번: 응시자는 시작 시각과 종료 시각 사이에만 응시를 시작할 수 있다.
  if (t < opts.startsAt.getTime()) return "아직 시작하지 않은 대회입니다.";
  if (t > opts.endsAt.getTime()) return "이미 끝난 대회입니다.";
  // 공고 2.2절 3번: 승인한 문항이 5개 이상 20개 이하일 때만 시작할 수 있다.
  if (opts.approvedCount < MIN_APPROVED) {
    return `승인한 문항이 ${opts.approvedCount}개여서 응시를 시작할 수 없습니다. (5개 이상 필요)`;
  }
  if (opts.approvedCount > MAX_APPROVED) {
    return `승인한 문항이 ${opts.approvedCount}개여서 응시를 시작할 수 없습니다. (20개 이하여야 함)`;
  }
  return null;
}
