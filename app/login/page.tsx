// 로그인 화면.
// 공고 2.6.1항: 「로그인 칸은 첫 화면이나 /login 화면에 둠」
// 공고 2.6.2항: login-email, login-password, login-submit
// login-github 단추는 PLAN T06 에서 더한다 (깃허브 OAuth 앱 설정이 필요함).

import Link from "next/link";
import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm px-4 py-10">
      <h1 className="text-xl font-bold">로그인</h1>
      <LoginForm />
      <p className="mt-6 text-sm">
        <Link href="/" className="underline">
          첫 화면으로
        </Link>
      </p>
    </div>
  );
}
