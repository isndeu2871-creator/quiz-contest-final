"use server";

import { redirect } from "next/navigation";
import { siteOrigin } from "@/lib/site-url";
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

/**
 * 깃허브 로그인 (공고 2.6.2항 login-github, 공고 3.1.1항 기본 기능 ⑦).
 *
 * 공고 2.6.2항
 *   - 누르면 깃허브 인증 화면으로 이동해야 한다.
 *   - 인증 뒤 이 앱의 배포 주소로 복귀해야 한다.
 *
 * 흐름
 *   1) 이 동작이 Supabase 에 물어 깃허브 인증 주소를 받는다.
 *   2) 그 주소로 보낸다 (github.com/login/oauth/authorize…).
 *   3) 깃허브가 Supabase 로 돌려보낸다.
 *   4) Supabase 가 이 앱의 /auth/callback 으로 돌려보낸다.
 *   5) /auth/callback 이 code 를 세션으로 바꾸고 첫 화면으로 보낸다.
 *
 * 돌아올 주소는 지금 요청이 들어온 주소에서 뽑는다 (lib/site-url.ts).
 * 깃허브 쪽 설정이 안 되어 있으면 Supabase 가 오류를 주므로, 그때는
 * /login 으로 되돌리고 까닭을 보여 준다. 흰 화면으로 두지 않는다.
 */
export async function signInWithGithub() {
  const supabase = await createServerSupabase();
  const origin = await siteOrigin();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${origin}/auth/callback` },
  });

  if (error || !data?.url) {
    redirect("/login?github=설정되지+않음");
  }

  // 깃허브 인증 화면으로 보낸다.
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/");
}
