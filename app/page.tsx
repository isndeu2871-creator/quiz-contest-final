// 첫 화면 (서버 컴포넌트).
//
// 공고 2.6.1항이 첫 화면에 두라고 정한 것
//   - 대회 목록. 대회마다 대회 화면으로 가는 contest-link
//   - 시작 전·진행 중·끝난 대회를 모두 보여 줌
//   - 대회가 50개여도 1개 화면에 모두. 쪽 나누기·「더 보기」·개수 제한을 두지 않음
// 공고 2.6.3항
//   - 대회 개최 칸(여기에 둔다). contest-new 는 같은 칸이 있는 화면으로 가는 링크
//
// 외부인도 보는 화면이므로 목록은 로그인 없이 읽힌다.
// 다만 내려보내는 값은 공개해도 되는 것만 고른다 (공고 2.3절, DESIGN 3.2절).
// 정답·문항·응시 자료는 여기서 읽지 않는다.

import Link from "next/link";

import ContestForm from "@/app/contest-form";
import { getCurrentProfile } from "@/lib/auth/profile";
import { contestPhase, formatKst } from "@/lib/kst";
import { createAdminClient } from "@/lib/supabase/admin";

type ContestRow = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
};

export default async function Home() {
  const admin = createAdminClient();
  const { profile } = await getCurrentProfile();

  const { data, error } = await admin
    .from("qz_contests")
    // 공개해도 되는 열만. setter_id·source_text 는 내려보내지 않는다.
    .select("id, title, starts_at, ends_at")
    .order("starts_at", { ascending: false })
    .returns<ContestRow[]>();

  const contests = data ?? [];

  // 시각 판정은 전부 서버 시각으로 한다 (공고 2.2절 5번, CLAUDE.md 3장).
  const now = new Date();

  const isSetter = profile?.role === "setter";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">공정한 온라인 퀴즈 대회</h1>

      {isSetter ? (
        <section className="mt-8 rounded-lg border border-black/15 p-4 dark:border-white/20">
          <h2 className="text-lg font-semibold">대회 개최</h2>
          <ContestForm />
        </section>
      ) : null}

      <section className="mt-8">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">대회 목록</h2>
          {isSetter ? (
            <Link
              data-testid="contest-new"
              href="/contests/new"
              className="text-sm underline underline-offset-2"
            >
              대회 개최
            </Link>
          ) : null}
        </div>

        {error ? (
          <p className="mt-3 text-sm text-red-700 dark:text-red-400">
            대회 목록을 읽지 못했습니다: {error.message}
          </p>
        ) : contests.length === 0 ? (
          <p className="mt-3 text-sm text-black/70 dark:text-white/70">
            아직 개최된 대회가 없습니다.
          </p>
        ) : (
          // 쪽 나누기도 개수 제한도 두지 않는다 (공고 2.6.1항, 2026-12-04 더함).
          <ul className="mt-3 divide-y divide-black/10 dark:divide-white/15">
            {contests.map((c) => {
              const phase = contestPhase(c.starts_at, c.ends_at, now);
              return (
                <li key={c.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
                  <Link
                    data-testid="contest-link"
                    href={`/contests/${c.id}`}
                    className="font-medium underline underline-offset-2"
                  >
                    {c.title}
                  </Link>
                  <span className="rounded bg-black/10 px-1.5 py-0.5 text-xs dark:bg-white/15">
                    {phase}
                  </span>
                  <span className="text-xs text-black/60 dark:text-white/60">
                    {formatKst(c.starts_at)} ~ {formatKst(c.ends_at)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
