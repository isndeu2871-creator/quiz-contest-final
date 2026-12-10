// 순위표 화면 (공고 2.3절 4번, 2.6.8항).
//
// 외부인도 볼 수 있어야 한다 (공고 2.3절 4번, 2.6.8항, 공고 85행).
//   → 로그인을 요구하지 않는다.
//
// 내려보내는 것은 순위·이름·점수·걸린 시간뿐이다.
//   - 이메일을 보이지 않는다 (공고 2.3절 4번). qz_profiles 에는 이메일 열이 없고,
//     질의에서도 display_name 만 고른다.
//   - 응시자 id, 문항, 정답은 내려보내지 않는다.
//
// 넣을 응시 (공고 2.3절 4번)
//   - 제한 시간 안에 제출한 응시만. 지각 제출과 미제출은 제외한다.
//   - is_late 와 elapsed_sec 은 DB가 계산하는 열이므로 화면이 다시 재지 않는다.
//
// rank, score, elapsed 에는 숫자만 쓴다 (공고 2.6.8항).

import Link from "next/link";
import { notFound } from "next/navigation";

import { contestPhase, formatKst } from "@/lib/kst";
import { buildLeaderboard } from "@/lib/leaderboard";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AttemptRow = {
  score: number | null;
  elapsed_sec: number | null;
  is_late: boolean | null;
  submitted_at: string | null;
  qz_profiles: { display_name: string } | null;
};

export default async function LeaderboardPage({
  params,
}: PageProps<"/contests/[id]/leaderboard">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const admin = createAdminClient();

  const { data: contest } = await admin
    .from("qz_contests")
    .select("id, title, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle<{ id: string; title: string; starts_at: string; ends_at: string }>();

  if (!contest) notFound();

  const { data: attempts } = await admin
    .from("qz_attempts")
    // 이름 말고는 사람을 가리키는 것을 고르지 않는다.
    .select("score, elapsed_sec, is_late, submitted_at, qz_profiles(display_name)")
    .eq("contest_id", contest.id)
    .returns<AttemptRow[]>();

  const rows = buildLeaderboard(
    (attempts ?? []).map((a) => ({
      displayName: a.qz_profiles?.display_name ?? "(이름 없음)",
      score: a.score ?? 0,
      elapsedSec: a.elapsed_sec ?? 0,
      late: a.is_late === true,
      unsubmitted: a.submitted_at === null,
    })),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/contests/${contest.id}`} className="text-sm underline underline-offset-2">
        ← 대회 화면
      </Link>

      <h1 className="mt-4 text-2xl font-bold">순위표</h1>
      <p className="mt-1 text-sm text-black/70 dark:text-white/70">
        {contest.title} · {contestPhase(contest.starts_at, contest.ends_at, new Date())} ·{" "}
        {formatKst(contest.starts_at)} ~ {formatKst(contest.ends_at)}
      </p>
      <p className="mt-2 text-xs text-black/60 dark:text-white/60">
        제한 시간 안에 제출한 응시만 보입니다. 지각 제출과 미제출은 들어가지 않습니다.
        (공고 2.3절 4번)
      </p>

      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-black/70 dark:text-white/70">
          아직 순위표에 넣을 응시가 없습니다.
        </p>
      ) : (
        <table className="mt-6 w-full text-sm">
          <thead>
            <tr className="text-left text-black/60 dark:text-white/60">
              <th className="py-1 pr-4">순위</th>
              <th className="py-1 pr-4">이름</th>
              <th className="py-1 pr-4">점수</th>
              <th className="py-1">걸린 시간(초)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={`${r.rank}-${r.name}-${i}`}
                data-testid="leaderboard-row"
                className="border-t border-black/10 dark:border-white/15"
              >
                {/* 숫자만 (공고 2.6.8항) */}
                <td className="py-1 pr-4">
                  <span data-testid="rank">{r.rank}</span>
                </td>
                <td className="py-1 pr-4">
                  <span data-testid="name">{r.name}</span>
                </td>
                <td className="py-1 pr-4">
                  <span data-testid="score">{r.score}</span>
                </td>
                <td className="py-1">
                  <span data-testid="elapsed">{r.elapsedSec}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
