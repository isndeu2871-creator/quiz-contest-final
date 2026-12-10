// 대회 화면 (contest-link 가 가리키는 곳).
//
// 공고 2.6.1항: 문항 넣기 칸, 승인 단추, 응시 시작 단추를 이 화면에 둔다.
// 공고 2.6.1항: 외부인도 첫 화면의 대회 목록에서 이 화면을 거쳐 순위표로 갈 수 있어야 한다.
//   → 순위표는 따로 화면을 두고, 이 화면에 leaderboard-link 를 둔다 (공고 2.6.8항).
//     링크는 로그인 여부와 상관없이 늘 보인다. 외부인도 눌러 들어갈 수 있다.
//   → 내 답안도 따로 화면을 두고, 이 화면에 my-answers-link 를 둔다 (공고 2.6.7항).
//     이 링크는 자기 답안이 있는 응시자에게만 보인다.
//
// 누가 무엇을 보는가 (공고 2.3절)
//   - 외부인·응시자: 대회 이름과 시각만. 문항·정답·초안은 내려보내지 않는다.
//   - 그 대회의 출제자: 자료·문항·정답·초안과 승인 단추를 본다.
//     (공고 2.3절 1번: 정답 공개 시각 전에 정답을 볼 수 있는 사람은 그 대회의 출제자뿐)
//
// 판정은 모두 서버에서 한다. 문항은 출제자 본인일 때만 조회한다.

import Link from "next/link";
import { notFound } from "next/navigation";

import PlayerPanel from "./player-panel";
import SetterPanel, { type Draft } from "./setter-panel";
import { getCurrentProfile } from "@/lib/auth/profile";
import { contestPhase, formatKst } from "@/lib/kst";
import { createAdminClient } from "@/lib/supabase/admin";

type ContestRow = {
  id: string;
  setter_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  source_text: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ContestPage({
  params,
}: PageProps<"/contests/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const admin = createAdminClient();
  const { data } = await admin
    .from("qz_contests")
    .select("id, setter_id, title, starts_at, ends_at, source_text")
    .eq("id", id)
    .maybeSingle<ContestRow>();

  if (!data) notFound();

  const now = new Date();
  const phase = contestPhase(data.starts_at, data.ends_at, now);

  // 이 대회의 출제자 본인인가. 문항과 정답은 이때만 읽는다 (공고 2.3절 1번).
  const { userId, profile } = await getCurrentProfile();
  const isOwner = !!userId && userId === data.setter_id;
  const isPlayer = profile?.role === "player";

  // 응시자에게는 자기 응시만 알려 준다. 남의 응시는 내려보내지 않는다 (공고 2.3절 3번).
  let myAttempt: { submitted_at: string | null } | null = null;
  if (isPlayer && userId) {
    const { data: a } = await admin
      .from("qz_attempts")
      .select("submitted_at")
      .eq("contest_id", data.id)
      .eq("player_id", userId)
      .maybeSingle<{ submitted_at: string | null }>();
    myAttempt = a ?? null;
  }

  // 출제자가 보는 응시 목록 (공고 2.6.1항, 2.2절 8번). 이메일은 넣지 않는다.
  let attemptRows: {
    id: string;
    display_name: string;
    leave_count: number;
    submitted_at: string | null;
  }[] = [];
  if (isOwner) {
    const { data: rows } = await admin
      .from("qz_attempts")
      .select("id, leave_count, submitted_at, player_id, qz_profiles(display_name)")
      .eq("contest_id", data.id)
      .order("started_at", { ascending: true })
      .returns<
        {
          id: string;
          leave_count: number;
          submitted_at: string | null;
          player_id: string;
          qz_profiles: { display_name: string } | null;
        }[]
      >();
    attemptRows = (rows ?? []).map((r) => ({
      id: r.id,
      display_name: r.qz_profiles?.display_name ?? "(이름 없음)",
      leave_count: r.leave_count ?? 0,
      submitted_at: r.submitted_at,
    }));
  }

  let drafts: Draft[] = [];
  let approvedQuestions: Draft[] = [];

  if (isOwner) {
    const { data: qs } = await admin
      .from("qz_questions")
      .select(
        "id, body, choices, correct_choice, criterion, evidence, evidence_source, approved",
      )
      .eq("contest_id", data.id)
      .order("created_at", { ascending: true })
      .returns<(Draft & { approved: boolean })[]>();

    for (const q of qs ?? []) {
      (q.approved ? approvedQuestions : drafts).push(q);
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm underline underline-offset-2">
        ← 첫 화면
      </Link>

      <h1 className="mt-4 text-2xl font-bold">{data.title}</h1>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-black/60 dark:text-white/60">상태</dt>
        <dd>{phase}</dd>
        <dt className="text-black/60 dark:text-white/60">시작 시각</dt>
        <dd>{formatKst(data.starts_at)}</dd>
        <dt className="text-black/60 dark:text-white/60">종료 시각</dt>
        <dd>{formatKst(data.ends_at)}</dd>
      </dl>

      {/* 순위표 링크 — 외부인도 볼 수 있어야 한다 (공고 2.6.8항, 2.3절 4번).
          내 답안 링크 — 제출한 응시자에게만 (공고 2.6.7항, 2.3절 3번). */}
      <nav className="mt-4 flex flex-wrap gap-4 text-sm">
        <Link
          href={`/contests/${data.id}/leaderboard`}
          data-testid="leaderboard-link"
          className="underline underline-offset-2"
        >
          순위표 보기
        </Link>
        {isPlayer && myAttempt?.submitted_at ? (
          <Link
            href={`/contests/${data.id}/my-answers`}
            data-testid="my-answers-link"
            className="underline underline-offset-2"
          >
            내 답안 보기
          </Link>
        ) : null}
      </nav>

      {isPlayer ? (
        <PlayerPanel
          contestId={data.id}
          hasAttempt={!!myAttempt}
          submitted={!!myAttempt?.submitted_at}
        />
      ) : null}

      {isOwner ? (
        <SetterPanel
          contestId={data.id}
          sourceText={data.source_text}
          drafts={drafts}
          approved={approvedQuestions}
          locked={phase !== "시작 전"}
        />
      ) : null}

      {/* 출제자가 보는 응시 목록 (공고 2.6.1항). 응시마다 leave-count 를 둔다.
          출제자는 대회를 개최한 감독자이므로 이 횟수를 본다 (공고 2.2절 8번).
          이름만 보이고 이메일은 넣지 않는다. */}
      {isOwner ? (
        <section className="mt-8 rounded-lg border border-black/15 p-4 dark:border-white/20">
          <h2 className="text-lg font-semibold">응시 목록 ({attemptRows.length}명)</h2>
          {attemptRows.length === 0 ? (
            <p className="mt-2 text-sm text-black/70 dark:text-white/70">
              아직 응시한 사람이 없습니다.
            </p>
          ) : (
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-black/60 dark:text-white/60">
                  <th className="py-1">이름</th>
                  <th className="py-1">제출</th>
                  <th className="py-1">화면 이탈</th>
                </tr>
              </thead>
              <tbody>
                {attemptRows.map((a) => (
                  <tr key={a.id} className="border-t border-black/10 dark:border-white/15">
                    <td className="py-1">{a.display_name}</td>
                    <td className="py-1">{a.submitted_at ? "제출함" : "아직"}</td>
                    <td className="py-1">
                      <span data-testid="leave-count">{a.leave_count}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}
    </div>
  );
}
