// 첫 화면 (서버 컴포넌트).
//
// 공고 2.6.1항의 대회 목록(contest-link)과 2.6.3항의 contest-new 는 PLAN T07·T09 에서 넣는다.
// 여기서는 T04 에서 만든 서버 경로가 실제로 DB 에 닿는지만 확인한다.
//
// 읽기는 createAdminClient(secret 키)로만 한다. DESIGN 3.2절.

import { createAdminClient } from "@/lib/supabase/admin";

export default async function Home() {
  const supabase = createAdminClient();

  // 외부인도 보는 화면이므로 공개해도 되는 값만 읽는다.
  const { count, error } = await supabase
    .from("qz_contests")
    .select("id", { count: "exact", head: true });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">공정한 온라인 퀴즈 대회</h1>

      <p className="mt-3 text-sm text-black/70 dark:text-white/70">
        {error
          ? `DB 읽기 실패: ${error.message}`
          : `등록된 대회 ${count ?? 0}개. 대회 목록과 대회 개최는 아직 만들지 않았다.`}
      </p>
    </div>
  );
}
