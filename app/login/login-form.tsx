"use client";

import { useActionState } from "react";
import {
  signInWithGithub,
  signInWithPassword,
  type AuthState,
} from "@/app/actions/auth";

const initial: AuthState = { message: "" };

export default function LoginForm({ githubError }: { githubError?: string }) {
  const [state, formAction, pending] = useActionState(
    signInWithPassword,
    initial,
  );

  return (
    <>
    {/* 깃허브 로그인 (공고 2.6.2항 login-github).
        누르면 깃허브 인증 화면으로 가고, 인증 뒤 이 앱의 배포 주소로 돌아온다.
        양식을 따로 둔 까닭: 이메일 로그인 양식 안에 넣으면 그 양식의
        required 칸(이메일·비밀번호)을 채우지 않으면 눌리지 않는다. */}
    <form action={signInWithGithub} className="mt-6">
      <button
        data-testid="login-github"
        type="submit"
        className="w-full rounded border border-black/25 px-4 py-2 text-sm dark:border-white/30"
      >
        깃허브로 로그인
      </button>
    </form>

    {githubError ? (
      <p className="mt-2 text-sm text-red-600 dark:text-red-400">
        깃허브 로그인을 마치지 못했습니다 — {githubError}
      </p>
    ) : null}

    <p className="mt-6 text-xs text-black/60 dark:text-white/60">
      또는 이메일과 비밀번호로 로그인
    </p>

    <form action={formAction} className="mt-2 flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm">이메일</span>
        <input
          data-testid="login-email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className="rounded border border-black/20 dark:border-white/25 px-3 py-2"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm">비밀번호</span>
        <input
          data-testid="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded border border-black/20 dark:border-white/25 px-3 py-2"
        />
      </label>

      <button
        data-testid="login-submit"
        type="submit"
        disabled={pending}
        className="mt-2 rounded bg-black px-4 py-2 text-white disabled:opacity-50 dark:bg-white dark:text-black"
      >
        {pending ? "로그인 중" : "로그인"}
      </button>

      {state.message ? (
        <p className="text-sm text-red-600 dark:text-red-400">
          {state.message}
        </p>
      ) : null}
    </form>
    </>
  );
}
