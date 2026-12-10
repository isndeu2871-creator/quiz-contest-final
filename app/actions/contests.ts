"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentProfile } from "@/lib/auth/profile";
import { contestLengthError, parseKstInput } from "@/lib/kst";
import { createAdminClient } from "@/lib/supabase/admin";

// 대회 개최 (공고 3.1.1항 기본 기능 ①).
//
// 지키는 규칙
//  - 공고 2.2절 1번: 출제자만 대회를 개최할 수 있다.
//  - 공고 2.2절 3번: 대회 길이는 6분 이상 24시간 이하.
//  - 공고 2.6.10항: 시각 칸의 값을 한국 시각으로 읽는다.
//  - 공고 2.4절: 금지한 동작은 result 에 「막힘」으로 알린다.
//  - 공고 2.4절·3.1.1항: 화면뿐 아니라 서버가 막는다. 길이 제한은 DB 제약
//    (qz_contests_length_chk)으로도 막혀 있다.
//
// setter_id 는 양식에서 받지 않는다. 반드시 로그인한 사람의 id 를 쓴다.
// 양식에서 받으면 남의 이름으로 대회를 열 수 있다.

export type ContestFormState = { result: string };

export const emptyContestFormState: ContestFormState = { result: "" };

function blocked(why: string): ContestFormState {
  // 공고 2.6.8항: result 의 첫 낱말은 「제출」·「지각」·「막힘」·「실패」 중 하나다.
  return { result: `막힘 — ${why}` };
}

export async function createContest(
  _prev: ContestFormState,
  formData: FormData,
): Promise<ContestFormState> {
  const { userId, profile } = await getCurrentProfile();

  if (!userId) return blocked("로그인해야 대회를 개최할 수 있습니다.");
  if (!profile) return blocked("역할이 정해지지 않은 계정입니다.");
  if (profile.role !== "setter") {
    // 공고 2.2절 1번
    return blocked("출제자만 대회를 개최할 수 있습니다.");
  }

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return blocked("대회 이름이 비었습니다.");

  const starts = parseKstInput(formData.get("starts"));
  if (!starts) return blocked("시작 시각을 읽을 수 없습니다.");

  const ends = parseKstInput(formData.get("ends"));
  if (!ends) return blocked("종료 시각을 읽을 수 없습니다.");

  if (ends.getTime() <= starts.getTime()) {
    return blocked("종료 시각이 시작 시각보다 뒤여야 합니다.");
  }

  // 공고 2.2절 3번
  const lengthError = contestLengthError(starts, ends);
  if (lengthError) return blocked(lengthError);

  const admin = createAdminClient();
  const { error } = await admin.from("qz_contests").insert({
    setter_id: userId,
    title,
    starts_at: starts.toISOString(),
    ends_at: ends.toISOString(),
  });

  if (error) return blocked(`저장하지 못했습니다. (${error.message})`);

  // 첫 화면의 대회 목록에 바로 보이게 한다 (공고 2.6.1항).
  revalidatePath("/");
  redirect("/");
}
