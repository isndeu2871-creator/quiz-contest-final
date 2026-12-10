// 깃허브 인증 뒤 돌아오는 곳 (공고 2.6.2항, 공고 3.1.1항 기본 기능 ⑦).
//
// Supabase 가 `?code=…` 를 붙여 이리로 보낸다. 그 code 를 세션으로 바꾸고
// 쿠키를 심은 뒤 앱 화면으로 보낸다.
//
// 역할 (공고 2.1절)
//   - 깃허브로 처음 들어온 사람은 qz_profiles 에 줄이 없다.
//   - 공고 2.1절은 역할을 「첫 로그인 뒤 화면에서 선택」하는 방법을 허용한다.
//     → 역할이 없으면 /role 로 보낸다.
//   - 역할이 이미 있으면 첫 화면으로 보낸다. 역할은 바꿀 수 없다.

import { NextResponse } from "next/server";

import { getCurrentProfile } from "@/lib/auth/profile";
import { siteOrigin } from "@/lib/site-url";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const origin = await siteOrigin();
  const url = new URL(request.url);

  // 깃허브나 Supabase 가 거절한 경우
  const oauthError = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  if (oauthError) {
    return NextResponse.redirect(
      `${origin}/login?github=${encodeURIComponent(oauthError)}`,
    );
  }

  const code = url.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(`${origin}/login?github=${encodeURIComponent("인증 코드가 없습니다")}`);
  }

  const supabase = await createServerSupabase();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${origin}/login?github=${encodeURIComponent("세션을 만들지 못했습니다")}`,
    );
  }

  const { profile } = await getCurrentProfile();
  return NextResponse.redirect(profile ? `${origin}/` : `${origin}/role`);
}
