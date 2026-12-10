// 순위표 (공고 2.3절 4번, 2.6.8항).
//
// 공고 2.3절 4번
//   - 순위표에는 제한 시간 안에 답안을 제출한 응시만 보여 준다.
//     지각 제출과 미제출은 제외한다.
//   - 순위, 이름(display_name), 점수, 문제 풀이에 걸린 시간만 보인다.
//   - 이메일을 보이지 말아야 한다.
//   - 점수와 걸린 시간(초)이 모두 같으면 같은 순위다.
//   - 다음 순위는 그 인원만큼 건너뛴다 (예: 1, 1, 3).
//   - 외부인도 볼 수 있어야 한다.
// 공고 2.2절 6번: 동점이면 걸린 시간이 짧은 사람이 앞선다.

export type LeaderboardInput = {
  displayName: string;
  score: number;
  elapsedSec: number;
  /** 지각 제출인가 (공고 2.2절 5번) */
  late: boolean;
  /** 아직 제출하지 않았는가 */
  unsubmitted: boolean;
};

export type LeaderboardRow = {
  rank: number;
  name: string;
  score: number;
  elapsedSec: number;
};

/**
 * 순위표 행을 만든다.
 * 넣을 수 없는 응시(지각·미제출)는 걸러낸다. 이메일은 애초에 받지 않는다.
 */
export function buildLeaderboard(entries: LeaderboardInput[]): LeaderboardRow[] {
  const eligible = entries.filter((e) => !e.late && !e.unsubmitted);

  // 점수 내림차순, 같으면 걸린 시간 오름차순 (공고 2.2절 6번)
  const sorted = [...eligible].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.elapsedSec - b.elapsedSec;
  });

  const rows: LeaderboardRow[] = [];
  let lastScore: number | null = null;
  let lastElapsed: number | null = null;
  let lastRank = 0;

  sorted.forEach((e, i) => {
    // 점수와 걸린 시간이 모두 같을 때만 같은 순위다 (공고 2.3절 4번).
    const sameAsPrev = e.score === lastScore && e.elapsedSec === lastElapsed;
    // 같지 않으면 지금까지의 인원 수 + 1 이 순위다 → 그만큼 건너뛴다 (1, 1, 3).
    const rank = sameAsPrev ? lastRank : i + 1;

    rows.push({
      rank,
      name: e.displayName,
      score: e.score,
      elapsedSec: e.elapsedSec,
    });

    lastScore = e.score;
    lastElapsed = e.elapsedSec;
    lastRank = rank;
  });

  return rows;
}

/**
 * 정답 공개 시각 = 대회의 종료 시각 + 제한 시간 (공고 2.3절 1번).
 * 그 전에는 그 대회의 출제자 말고는 누구도 정답을 볼 수 없다.
 */
export function answersRevealAt(endsAt: Date, limitSec: number): Date {
  return new Date(endsAt.getTime() + limitSec * 1000);
}

export function answersRevealed(endsAt: Date, limitSec: number, now: Date): boolean {
  return now.getTime() >= answersRevealAt(endsAt, limitSec).getTime();
}
