import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { publishableKey, supabaseUrl } from "./env";

// publishable 키 클라이언트 (옛 이름 anon).
//
// 쓰임은 하나뿐이다 — 쿠키에 든 사용자 세션을 읽어 "누가 로그인했는가"를
// 서버에서 확인하는 것. 이 역할(anon / authenticated)은 qz_ 테이블에
// 아무 권한이 없으므로(권한 0건), 이 클라이언트로는 대회·문항·응시 자료를
// 읽을 수 없다. 자료 읽기·쓰기는 createAdminClient 로만 한다.
//
// 확인한 값 (실제 HTTP 요청)
//   publishable 키로 qz_ 테이블 5개 select → 전부 HTTP 401 (42501)
//
// Next.js 16 에서 cookies() 는 비동기이므로 이 함수도 async 다.

export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl(), publishableKey(), {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다.
          // 세션 갱신은 미들웨어나 Server Action 에서 이뤄진다.
        }
      },
    },
  });
}

// 로그인한 사용자를 돌려준다. 로그인하지 않았으면 null.
// getUser() 는 Supabase 서버에 물어 토큰을 검증한다.
// 쿠키의 값만 믿지 않기 위해 getSession() 대신 이것을 쓴다.
export async function getCurrentUser() {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ?? null;
}
