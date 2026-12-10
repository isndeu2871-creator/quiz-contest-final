// lib/leaderboard.ts 시험 — 공고 2.3절 4번, 2.2절 6번, 2.3절 1번.
//
// 실행: node --test tests/

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  answersRevealAt,
  answersRevealed,
  buildLeaderboard,
} from "../lib/leaderboard.ts";

const ok = (displayName, score, elapsedSec, extra = {}) => ({
  displayName,
  score,
  elapsedSec,
  late: false,
  unsubmitted: false,
  ...extra,
});

test("점수 내림차순, 같으면 걸린 시간이 짧은 쪽이 앞선다 (공고 2.2절 6번)", () => {
  const rows = buildLeaderboard([
    ok("가", 3, 100),
    ok("나", 5, 200),
    ok("다", 3, 50),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.rank, r.name]),
    [
      [1, "나"],
      [2, "다"],
      [3, "가"],
    ],
  );
});

test("점수와 걸린 시간이 모두 같으면 같은 순위이고, 다음은 건너뛴다 (공고 2.3절 4번)", () => {
  const rows = buildLeaderboard([
    ok("가", 5, 100),
    ok("나", 5, 100),
    ok("다", 4, 90),
  ]);
  // 공고의 예: 순위 1, 1, 3
  assert.deepEqual(rows.map((r) => r.rank), [1, 1, 3]);
});

test("세 명이 동점이면 1,1,1,4 가 된다", () => {
  const rows = buildLeaderboard([
    ok("가", 5, 100),
    ok("나", 5, 100),
    ok("다", 5, 100),
    ok("라", 1, 10),
  ]);
  assert.deepEqual(rows.map((r) => r.rank), [1, 1, 1, 4]);
});

test("점수가 같아도 걸린 시간이 다르면 다른 순위다 (공고 2.3절 4번)", () => {
  const rows = buildLeaderboard([ok("가", 5, 100), ok("나", 5, 101)]);
  assert.deepEqual(rows.map((r) => r.rank), [1, 2]);
});

test("지각 제출은 순위표에 넣지 않는다 (공고 2.3절 4번)", () => {
  const rows = buildLeaderboard([
    ok("가", 5, 100),
    ok("지각한사람", 0, 400, { late: true }),
  ]);
  assert.deepEqual(rows.map((r) => r.name), ["가"]);
});

test("미제출은 순위표에 넣지 않는다 (공고 2.3절 4번)", () => {
  const rows = buildLeaderboard([
    ok("가", 5, 100),
    ok("안낸사람", 0, 0, { unsubmitted: true }),
  ]);
  assert.deepEqual(rows.map((r) => r.name), ["가"]);
});

test("아무도 없으면 빈 순위표다", () => {
  assert.deepEqual(buildLeaderboard([]), []);
  assert.deepEqual(buildLeaderboard([ok("가", 1, 1, { late: true })]), []);
});

test("순위표 행에는 이름·점수·걸린 시간만 있다 (이메일 금지, 공고 2.3절 4번)", () => {
  const rows = buildLeaderboard([ok("가", 5, 100)]);
  assert.deepEqual(Object.keys(rows[0]).sort(), ["elapsedSec", "name", "rank", "score"]);
});

test("정답 공개 시각은 종료 시각 + 제한 시간이다 (공고 2.3절 1번)", () => {
  const ends = new Date("2026-12-15T10:00:00Z");
  assert.equal(
    answersRevealAt(ends, 300).toISOString(),
    "2026-12-15T10:05:00.000Z",
  );
  assert.equal(answersRevealed(ends, 300, new Date("2026-12-15T10:04:59Z")), false);
  assert.equal(answersRevealed(ends, 300, new Date("2026-12-15T10:05:00Z")), true);
  assert.equal(answersRevealed(ends, 300, new Date("2026-12-15T10:05:01Z")), true);
});
