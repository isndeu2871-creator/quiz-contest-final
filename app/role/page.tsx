// 역할 정하기 화면 (공고 2.1절).
//
// 공고 2.1절은 역할을 정하는 방법 셋 가운데 하나를 고르라고 한다.
// 이 앱은 「첫 로그인 뒤 화면에서 선택」을 골랐다.
// 깃허브로 처음 들어온 사람은 qz_profiles 에 줄이 없으므로 여기로 온다.
//
// 역할이 이미 있으면 이 화면을 보여 주지 않는다. 바꿀 수 없기 때문이다.
// 화면에서 막는 것은 겉치레일 뿐이고, 서버(app/actions/profile.ts)와
// DB(트리거 qz_profiles_lock_role)가 다시 막는다 (공고 2.4절).

import Link from "next/link";
import { redirect } from "next/navigation";

import RoleForm from "./role-form";
import { getCurrentProfile } from "@/lib/auth/profile";
import { getCurrentUser } from "@/lib/supabase/server";

export default async function RolePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { profile } = await getCurrentProfile();
  if (profile) redirect("/");

  // 깃허브가 준 이름을 처음 값으로 제안한다. 사람이 고칠 수 있다.
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const suggested =
    typeof meta.user_name === "string"
      ? meta.user_name
      : typeof meta.preferred_username === "string"
        ? meta.preferred_username
        : "";

  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <Link href="/" className="text-sm underline underline-offset-2">
        ← 첫 화면
      </Link>

      <h1 className="mt-4 text-2xl font-bold">역할 정하기</h1>
      <p className="mt-2 text-sm text-black/70 dark:text-white/70">
        이 앱을 처음 쓰시는군요. 역할을 정해야 대회를 열거나 응시할 수 있습니다.
      </p>

      <RoleForm suggestedName={suggested} />
    </div>
  );
}
