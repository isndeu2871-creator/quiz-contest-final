"use client";

import { useActionState } from "react";
import { signInWithPassword, type AuthState } from "@/app/actions/auth";

const initial: AuthState = { message: "" };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(
    signInWithPassword,
    initial,
  );

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-3">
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
  );
}
