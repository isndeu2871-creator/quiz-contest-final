// 로그인 화면.
// 공고 2.6.1항: 「로그인 칸은 첫 화면이나 /login 화면에 둠」
// 공고 2.6.2항: login-email, login-password, login-submit, login-github
//
// 깃허브 로그인이 실패하면 /auth/callback 이 ?github=<까닭> 을 붙여 이리로
// 되돌린다. 흰 화면이나 Supabase 오류 화면으로 두지 않는다.

import Link from "next/link";

import LoginForm from "./login-form";

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const sp = await searchParams;
  const raw = sp?.github;
  const githubError = Array.isArray(raw) ? raw[0] : raw;

  return (
    <div className="mx-auto max-w-sm px-4 py-10">
      <h1 className="text-xl font-bold">로그인</h1>
      <LoginForm githubError={githubError} />
      <p className="mt-6 text-sm">
        <Link href="/" className="underline">
          첫 화면으로
        </Link>
      </p>
    </div>
  );
}
