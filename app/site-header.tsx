// 화면 위쪽 머리말.
// 로그인한 사람에게는 로그아웃 단추(공고 2.6.2항 logout)를,
// 로그인하지 않은 사람에게는 로그인 화면 링크를 보여 준다.
//
// 로그인은 했는데 역할이 없는 사람(깃허브로 처음 들어온 사람)에게는
// 역할 정하기 링크를 보여 준다 (공고 2.1절).

import Link from "next/link";

import { signOut } from "@/app/actions/auth";
import { getCurrentProfile } from "@/lib/auth/profile";

export default async function SiteHeader() {
  const { userId, profile } = await getCurrentProfile();

  return (
    <header className="flex items-center justify-between border-b border-black/10 dark:border-white/15 px-4 py-3">
      <Link href="/" className="text-sm font-semibold">
        공정한 온라인 퀴즈 대회
      </Link>

      {userId ? (
        <div className="flex items-center gap-4">
          {profile ? (
            <span className="text-sm text-black/60 dark:text-white/60">
              {profile.display_name} · {profile.role === "setter" ? "출제자" : "응시자"}
            </span>
          ) : (
            <Link href="/role" className="text-sm underline">
              역할 정하기
            </Link>
          )}
          <form action={signOut}>
            <button
              data-testid="logout"
              type="submit"
              className="text-sm underline"
            >
              로그아웃
            </button>
          </form>
        </div>
      ) : (
        <Link href="/login" className="text-sm underline">
          로그인
        </Link>
      )}
    </header>
  );
}
