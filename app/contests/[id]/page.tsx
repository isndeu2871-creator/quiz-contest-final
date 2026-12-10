// 대회 화면 (contest-link 가 가리키는 곳).
//
// 공고 2.6.1항: 문항 넣기 칸, 승인 단추, 응시 시작 단추를 이 화면에 둔다.
//   → 아직 만들지 않았다. PLAN T11 이후에서 넣는다.
// 공고 2.6.1항: 외부인도 첫 화면의 대회 목록에서 이 화면을 거쳐 순위표로 갈 수 있어야 한다.
//   → 순위표(leaderboard-link)도 아직 만들지 않았다.
//
// 지금 이 화면은 로그인 없이 볼 수 있고, 공개해도 되는 값만 내려보낸다.
// 문항·정답·응시 자료는 여기서 읽지 않는다 (공고 2.3절 1번).

import Link from "next/link";
import { notFound } from "next/navigation";

import { contestPhase, formatKst } from "@/lib/kst";
import { createAdminClient } from "@/lib/supabase/admin";

type ContestRow = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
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
    .select("id, title, starts_at, ends_at")
    .eq("id", id)
    .maybeSingle<ContestRow>();

  if (!data) notFound();

  const now = new Date();
  const phase = contestPhase(data.starts_at, data.ends_at, now);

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
    </div>
  );
}
