import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

// 공고 2.7.3항: 역할은 qz_profiles.role 에 있고 'setter' 또는 'player' 다.
// 공고 2.1절: 역할은 한 번 정하면 바꿀 수 없다.
export type Role = "setter" | "player";

export type Profile = {
  user_id: string;
  display_name: string;
  role: Role;
};

/**
 * 지금 로그인한 사람과 그 역할.
 *
 * 역할은 반드시 서버가 DB 에서 읽는다. 양식이나 쿠키에 담아 온 역할은
 * 절대 믿지 않는다 (공고 3.1.1항 허점 점검).
 *
 * qz_profiles 는 anon·authenticated 권한이 0건이므로 secret 키로만 읽힌다.
 */
export async function getCurrentProfile(): Promise<{
  userId: string | null;
  profile: Profile | null;
}> {
  const user = await getCurrentUser();
  if (!user) return { userId: null, profile: null };

  const admin = createAdminClient();
  const { data } = await admin
    .from("qz_profiles")
    .select("user_id, display_name, role")
    .eq("user_id", user.id)
    .maybeSingle<Profile>();

  return { userId: user.id, profile: data ?? null };
}
