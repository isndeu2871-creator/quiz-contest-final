"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

// 이메일·비밀번호 로그인 (공고 2.6.2항 login-email / login-password / login-submit)
//
// 로그인은 publishable 키 클라이언트로 한다. 세션 쿠키를 서버가 심는다.
// secret 키는 여기에 쓰지 않는다 — 자료 읽기·쓰기 전용이다 (DESIGN 3.2절).

export type AuthState = { message: string };

export async function signInWithPassword(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { message: "이메일과 비밀번호를 모두 넣어야 한다." };
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // 어떤 계정이 있는지 알려 주지 않기 위해 사유를 나누지 않는다.
    return { message: "로그인하지 못했다. 이메일과 비밀번호를 확인하라." };
  }

  redirect("/");
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/");
}
