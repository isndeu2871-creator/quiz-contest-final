import "server-only";

import { getCurrentProfile } from "@/lib/auth/profile";
import { createAdminClient } from "@/lib/supabase/admin";

// 대회를 고칠 수 있는 사람인지 서버가 검사한다.
//
// 공고 2.2절 1번: 출제자만, 그것도 자기가 만든 대회의 문항·정답만 등록·수정할 수 있다.
// 공고 2.2절 3번: 「대회의 시작 시각이 지나면 출제자도 그 대회의 문항, 정답,
//   시작 시각, 종료 시각을 고칠 수 없으며, 문항을 추가하거나, 삭제하거나,
//   승인하거나, 승인을 취소할 수도 없음」
//
// 시각 판정은 서버 시각으로만 한다. 브라우저 시각은 믿지 않는다.
// 화면에서 단추를 숨기는 것과 별개로, 모든 쓰기 동작이 이 검사를 거친다.

export type ContestForEdit = {
  id: string;
  setter_id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  source_text: string | null;
};

export type Guard =
  | { ok: true; userId: string; contest: ContestForEdit }
  | { ok: false; why: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function guardSetterEdit(contestId: unknown): Promise<Guard> {
  if (typeof contestId !== "string" || !UUID.test(contestId)) {
    return { ok: false, why: "대회를 찾을 수 없습니다." };
  }

  const { userId, profile } = await getCurrentProfile();
  if (!userId) return { ok: false, why: "로그인해야 합니다." };
  if (!profile) return { ok: false, why: "역할이 정해지지 않은 계정입니다." };
  if (profile.role !== "setter") {
    return { ok: false, why: "출제자만 문항을 등록할 수 있습니다." };
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("qz_contests")
    .select("id, setter_id, title, starts_at, ends_at, source_text")
    .eq("id", contestId)
    .maybeSingle<ContestForEdit>();

  if (!data) return { ok: false, why: "대회를 찾을 수 없습니다." };

  // 공고 2.2절 1번: 남의 대회는 고칠 수 없다.
  if (data.setter_id !== userId) {
    return { ok: false, why: "자기가 개최한 대회만 고칠 수 있습니다." };
  }

  // 공고 2.2절 3번: 시작 시각이 지나면 출제자도 고칠 수 없다.
  if (Date.now() >= new Date(data.starts_at).getTime()) {
    return { ok: false, why: "시작 시각이 지난 대회는 고칠 수 없습니다." };
  }

  return { ok: true, userId, contest: data };
}
