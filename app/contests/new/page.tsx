// 대회 개최 화면.
//
// 첫 화면에도 같은 칸이 있다. 이 화면은 공고 2.6.3항의 contest-new
// (= 대회 개최 칸이 있는 화면으로 가는 링크)가 가리키는 곳이다.
//
// 공고 2.2절 1번: 출제자만 대회를 개최할 수 있다.
// 출제자가 아니면 칸을 숨긴다 (공고 2.4절이 인정하는 3가지 방식 중 하나).
// 숨기는 것만으로 끝내지 않는다 — 서버 동작(app/actions/contests.ts)이
// 역할을 다시 검사하고, 길이 제한은 DB 제약으로도 막힌다.

import Link from "next/link";

import ContestForm from "@/app/contest-form";
import { getCurrentProfile } from "@/lib/auth/profile";

export default async function NewContestPage() {
  const { userId, profile } = await getCurrentProfile();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/" className="text-sm underline underline-offset-2">
        ← 첫 화면
      </Link>

      <h1 className="mt-4 text-2xl font-bold">대회 개최</h1>

      {!userId ? (
        <p className="mt-4 text-sm text-black/70 dark:text-white/70">
          대회를 개최하려면 <Link href="/login" className="underline">로그인</Link>해야 합니다.
        </p>
      ) : profile?.role !== "setter" ? (
        <p className="mt-4 text-sm text-black/70 dark:text-white/70">
          출제자만 대회를 개최할 수 있습니다. (공고 2.2절 1번)
        </p>
      ) : (
        <ContestForm />
      )}
    </div>
  );
}
