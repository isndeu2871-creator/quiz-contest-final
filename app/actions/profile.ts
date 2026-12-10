"use server";

// 역할 정하기 (공고 2.1절).
//
// 공고 2.1절
//   - 역할은 「가입 화면에서 선택」, 「첫 로그인 뒤 화면에서 선택」,
//     「DB에서 결정」 가운데 한 방법으로 정한다.
//     → 이 앱은 **첫 로그인 뒤 화면에서 선택**한다.
//   - 정한 역할은 qz_profiles.role 에 저장한다 (공고 2.7.3항).
//   - 역할은 한 번 정하면 바꿀 수 없다.
//
// 바꾸지 못하게 막는 곳이 셋이다 (공고 2.4절: 표시만으로 끝내지 않는다).
//   1) 화면 — 역할이 있으면 이 화면을 보여 주지 않는다.
//   2) 서버 — 여기서 이미 줄이 있으면 거절한다.
//   3) DB   — insert 만 쓰고 update 를 쓰지 않는다. user_id 가 기본 키라
//            두 번째 insert 는 DB 가 막는다. 역할을 바꾸는 update 는
//            트리거 qz_profiles_lock_role 이 막는다 (db/schema.sql 6장).

import { redirect } from "next/navigation";

import { blocked, failed, type FormState } from "@/lib/form-state";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/supabase/server";

const ROLES = ["setter", "player"] as const;

export async function chooseRole(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return blocked("로그인해야 역할을 정할 수 있습니다.");

  const admin = createAdminClient();

  // 이미 역할이 있으면 바꿀 수 없다 (공고 2.1절).
  const { data: existing } = await admin
    .from("qz_profiles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle<{ role: string }>();

  if (existing) {
    return blocked(
      `역할은 한 번 정하면 바꿀 수 없습니다. 지금 역할은 ${existing.role} 입니다. (공고 2.1절)`,
    );
  }

  const role = String(formData.get("role") ?? "");
  if (!ROLES.includes(role as (typeof ROLES)[number])) {
    return blocked("역할은 출제자(setter)나 응시자(player) 가운데 골라야 합니다.");
  }

  const displayName = String(formData.get("displayName") ?? "").trim();
  if (!displayName) return blocked("보일 이름을 넣어야 합니다.");
  if (displayName.length > 30) return blocked("보일 이름은 30자 이하여야 합니다.");

  // update 가 아니라 insert 다. 이미 있으면 DB 가 막는다.
  const { error } = await admin
    .from("qz_profiles")
    .insert({ user_id: user.id, display_name: displayName, role });

  if (error) return failed(`역할을 저장하지 못했습니다. ${error.message}`);

  redirect("/");
}
