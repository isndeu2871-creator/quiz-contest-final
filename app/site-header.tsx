// 화면 위쪽 머리말.
// 로그인한 사람에게는 로그아웃 단추(공고 2.6.2항 logout)를,
// 로그인하지 않은 사람에게는 로그인 화면 링크를 보여 준다.

import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/supabase/server";

export default async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="flex items-center justify-between border-b border-black/10 dark:border-white/15 px-4 py-3">
      <Link href="/" className="text-sm font-semibold">
        공정한 온라인 퀴즈 대회
      </Link>

      {user ? (
        <form action={signOut}>
          <button
            data-testid="logout"
            type="submit"
            className="text-sm underline"
          >
            로그아웃
          </button>
        </form>
      ) : (
        <Link href="/login" className="text-sm underline">
          로그인
        </Link>
      )}
    </header>
  );
}
