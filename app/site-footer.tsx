// 공고 2.6.9항 — 커밋 번호와 제출자
//
// - build-sha: 화면 아래의 커밋 번호 앞 7자리.
//   값은 NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA 를 쓴다.
// - submitter: 제출자 학번 끝 4자리와 이름. 커밋 번호 옆에 둔다.
// - 둘 다 로그인하지 않은 첫 화면에도 보여야 하므로 루트 레이아웃에서 부른다.

// 제출자 학번 끝 4자리와 이름 (공고 2.6.9항의 예: 「3017 홍길동」)
const SUBMITTER = "1972 임유주";

// 공고 2.6.9항이 정한 값은 NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA 이므로 이것을 먼저 쓴다.
//
// 다만 이 변수는 Vercel 의 "Automatically expose System Environment Variables"
// 가 켜져 있을 때만 생긴다. 꺼져 있으면 배포 앱의 build-sha 가 비어 버린다.
// 이 파일은 서버 컴포넌트에서만 쓰이므로(클라이언트 컴포넌트가 아니다),
// Vercel 이 항상 넣어 주는 서버 전용 VERCEL_GIT_COMMIT_SHA 를 대비책으로 둔다.
// 둘 다 없을 때만 local 로 표시한다 — 로컬 개발 중이라는 뜻이다.
const COMMIT_SHA =
  process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ??
  process.env.VERCEL_GIT_COMMIT_SHA ??
  "";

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
