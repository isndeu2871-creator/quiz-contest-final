// 첫 화면.
// 공고 2.6.1항의 대회 목록(contest-link)과 2.6.3항의 contest-new 는 PLAN T07·T09 에서 넣는다.
// T01 에서는 레이아웃과 화면 아래 표지(build-sha, submitter)만 세운다.

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">공정한 온라인 퀴즈 대회</h1>
      <p className="mt-3 text-sm text-black/70 dark:text-white/70">
        대회 목록과 대회 개최는 아직 만들지 않았다.
      </p>
    </div>
  );
}
