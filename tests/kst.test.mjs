// lib/kst.ts 시험.
//
// 왜 이 시험이 필요한가 — 공고 2.6.10항:
//   「배포한 앱의 서버가 시각 칸에 넣은 시각을 한국 시각으로 읽는지 확인해야 함」
//
// 배포 서버(Vercel)의 시간대는 UTC 다. 오프셋 없는 "2026-12-15T09:00" 을
// new Date() 에 그대로 넣으면 UTC 09:00 으로 읽혀 한국 시각보다 9시간 뒤가 된다.
// 이 시험은 그 실수가 되살아나면 바로 실패한다.
//
// 실행: node --test tests/

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  contestLengthError,
  contestPhase,
  formatKst,
  parseKstInput,
} from "../lib/kst.ts";

// 한국 09:00 == UTC 00:00
const KST_0900 = "2026-12-15T00:00:00.000Z";

test("오프셋 없는 datetime-local 값을 한국 시각으로 읽는다 (공고 2.6.10항)", () => {
  // 채점 프로그램이 datetime-local 칸에 넣는 형식
  assert.equal(parseKstInput("2026-12-15T09:00")?.toISOString(), KST_0900);
});

test("초가 붙어도 한국 시각으로 읽는다", () => {
  assert.equal(parseKstInput("2026-12-15T09:00:00")?.toISOString(), KST_0900);
});

test("오프셋이 붙은 글 칸 값은 그 오프셋을 그대로 쓴다 (공고 2.6.10항)", () => {
  // 채점 프로그램이 글 칸에 넣는 형식
  assert.equal(
    parseKstInput("2026-12-15T09:00:00+09:00")?.toISOString(),
    KST_0900,
  );
});

test("UTC 로 적힌 값은 UTC 로 읽는다", () => {
  assert.equal(parseKstInput("2026-12-15T00:00:00Z")?.toISOString(), KST_0900);
});

test("서버 시간대가 UTC 든 한국이든 결과가 같다", () => {
  // process.env.TZ 를 바꿔도 결과가 변하지 않아야 한다.
  const before = process.env.TZ;
  try {
    process.env.TZ = "UTC";
    const utc = parseKstInput("2026-12-15T09:00")?.toISOString();
    process.env.TZ = "Asia/Seoul";
    const kst = parseKstInput("2026-12-15T09:00")?.toISOString();
    process.env.TZ = "America/New_York";
    const ny = parseKstInput("2026-12-15T09:00")?.toISOString();
    assert.equal(utc, KST_0900);
    assert.equal(kst, KST_0900);
    assert.equal(ny, KST_0900);
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});

test("읽을 수 없는 값은 null 이다", () => {
  for (const bad of ["", "   ", "오늘", "2026-13-45T99:99", null, undefined, 5]) {
    assert.equal(parseKstInput(bad), null, `입력: ${String(bad)}`);
  }
});

test("대회 길이는 6분 이상 24시간 이하여야 한다 (공고 2.2절 3번)", () => {
  const s = new Date("2026-12-15T00:00:00Z");
  const at = (min) => new Date(s.getTime() + min * 60_000);

  assert.equal(contestLengthError(s, at(6)), null, "6분은 된다");
  assert.equal(contestLengthError(s, at(60)), null, "1시간은 된다");
  assert.equal(contestLengthError(s, at(24 * 60)), null, "24시간은 된다");

  assert.notEqual(contestLengthError(s, at(5)), null, "5분은 막아야 한다");
  assert.notEqual(contestLengthError(s, at(24 * 60 + 1)), null, "24시간 1분은 막아야 한다");
});

test("대회 상태는 서버 시각으로 정한다 (공고 2.6.1항)", () => {
  const starts = "2026-12-15T00:00:00Z";
  const ends = "2026-12-15T01:00:00Z";

  assert.equal(contestPhase(starts, ends, new Date("2026-12-14T23:59:59Z")), "시작 전");
  assert.equal(contestPhase(starts, ends, new Date("2026-12-15T00:00:00Z")), "진행 중");
  assert.equal(contestPhase(starts, ends, new Date("2026-12-15T00:30:00Z")), "진행 중");
  assert.equal(contestPhase(starts, ends, new Date("2026-12-15T01:00:00Z")), "진행 중");
  assert.equal(contestPhase(starts, ends, new Date("2026-12-15T01:00:01Z")), "끝남");
});

test("화면에 보이는 시각은 한국 시각이다", () => {
  assert.equal(formatKst(KST_0900), "2026-12-15 09:00");
});
