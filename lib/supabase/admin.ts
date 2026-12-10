import "server-only";

import { createClient } from "@supabase/supabase-js";
import { secretKey, supabaseUrl } from "./env";

// secret 키 클라이언트 (옛 이름 service_role).
//
// DESIGN 3.2절 — 강의 7장 방식(서버 선별 전송)
//   모든 읽기·쓰기는 이 클라이언트를 거친다. 서버가
//   ① 로그인 ② 역할 ③ 소유권 ④ 서버 시각을 검사한 뒤
//   필요한 열만 골라 브라우저로 내려보낸다.
//
// 주의
//   - 이 클라이언트는 RLS 를 우회한다. 검사 없이 결과를 그대로
//     브라우저로 내려보내면 안 된다.
//   - 세션을 저장하지 않는다. 사용자 세션은 createServerClient 쪽이 다룬다.
//   - "server-only" 때문에 클라이언트 컴포넌트에서 import 하면 빌드가 실패한다.

export function createAdminClient() {
  return createClient(supabaseUrl(), secretKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
