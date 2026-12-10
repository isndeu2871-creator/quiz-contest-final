// 공고 2.6.9항 — 커밋 번호와 제출자
//
// - build-sha: 화면 아래의 커밋 번호 앞 7자리.
//   값은 NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA 를 쓴다.
// - submitter: 제출자 학번 끝 4자리와 이름. 커밋 번호 옆에 둔다.
// - 둘 다 로그인하지 않은 첫 화면에도 보여야 하므로 루트 레이아웃에서 부른다.

// 제출자 학번 끝 4자리와 이름 (공고 2.6.9항의 예: 「3017 홍길동」)
const SUBMITTER = "1972 임유주";

// NEXT_PUBLIC_ 값은 빌드 때 박히므로 process.env 를 통째로 훑지 않고 직접 적는다.
const COMMIT_SHA = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "";

export default function SiteFooter() {
  const buildSha = COMMIT_SHA.slice(0, 7) || "local";

  return (
    <footer className="border-t border-black/10 dark:border-white/15 px-4 py-3">
      <p className="text-xs text-black/60 dark:text-white/60">
        <span data-testid="build-sha">{buildSha}</span>
        {" · "}
        <span data-testid="submitter">{SUBMITTER}</span>
      </p>
    </footer>
  );
}
