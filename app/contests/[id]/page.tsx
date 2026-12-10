// 대회 화면 (contest-link 가 가리키는 곳).
//
// 공고 2.6.1항: 문항 넣기 칸, 승인 단추, 응시 시작 단추를 이 화면에 둔다.
//   → 문항 넣기 칸과 승인 단추는 넣었다. 응시 시작 단추는 아직 없다.
// 공고 2.6.1항: 외부인도 첫 화면의 대회 목록에서 이 화면을 거쳐 순위표로 갈 수 있어야 한다.
//   → 순위표(leaderboard-link)는 아직 만들지 않았다.
//
// 누가 무엇을 보는가 (공고 2.3절)
//   - 외부인·응시자: 대회 이름과 시각만. 문항·정답·초안은 내려보내지 않는다.
//   - 그 대회의 출제자: 자료·문항·정답·초안과 승인 단추를 본다.
//     (공고 2.3절 1번: 정답 공개 시각 전에 정답을 볼 수 있는 사람은 그 대회의 출제자뿐)
//
// 판정은 모두 서버에서 한다. 문항은 출제자 본인일 때만 조회한다.

import Link from "next/link";
import { notFound } from "next/navigation";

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
  const { userId } = await getCurrentProfile();
  const isOwner = !!userId && userId === data.setter_id;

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

      {isOwner ? (
        <SetterPanel
          contestId={data.id}
          sourceText={data.source_text}
          drafts={drafts}
          approved={approvedQuestions}
          locked={phase !== "시작 전"}
        />
      ) : null}
    </div>
  );
}
