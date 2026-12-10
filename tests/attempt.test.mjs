// lib/attempt.ts 시험 — 공고 2.2절 4~8번.
//
// 실행: node --test tests/

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  ATTEMPT_LIMIT_SEC,
  choicePermutation,
  elapsedSec,
  isLate,
  makeAttemptOrder,
  scoreOf,
  shuffled,
  startAttemptError,
} from "../lib/attempt.ts";

const T0 = new Date("2026-12-15T09:00:00Z");
const at = (sec) => new Date(T0.getTime() + sec * 1000);

test("제한 시간은 300초다 (공고 2.2절 5번)", () => {
  assert.equal(ATTEMPT_LIMIT_SEC, 300);
});

test("걸린 시간은 초 단위로 소수점 아래를 버린다 (공고 2.2절 6번)", () => {
  assert.equal(elapsedSec(T0, new Date(T0.getTime() + 1999)), 1);
  assert.equal(elapsedSec(T0, at(42)), 42);
  assert.equal(elapsedSec(T0, at(300)), 300);
});

test("300초까지는 지각이 아니고, 넘으면 지각이다 (공고 2.2절 5번)", () => {
  assert.equal(isLate(T0, at(299)), false);
  assert.equal(isLate(T0, at(300)), false, "정확히 300초는 「지난 뒤」가 아니다");
  assert.equal(isLate(T0, at(301)), true);
  // 채점 프로그램은 300초가 지나고 15초쯤 뒤에 제출한다 (공고 2.2절 5번)
  assert.equal(isLate(T0, at(315)), true);
});

test("점수는 맞힌 문항 수이고, 지각이면 0점이다 (공고 2.2절 6번)", () => {
  const correct = new Map([["q1", 1], ["q2", 2], ["q3", 3]]);
  const answers = new Map([["q1", 1], ["q2", 4], ["q3", 3]]);
  assert.equal(scoreOf(answers, correct, false), 2);
  assert.equal(scoreOf(answers, correct, true), 0, "지각은 0점");
  assert.equal(scoreOf(new Map(), correct, false), 0, "안 고르면 0점");
});

test("섞어도 원소가 그대로 있고 원본은 바뀌지 않는다 (공고 2.2절 7번)", () => {
  const src = ["a", "b", "c", "d", "e"];
  const copy = [...src];
  for (let i = 0; i < 200; i++) {
    const out = shuffled(src);
    assert.equal(out.length, src.length);
    assert.deepEqual([...out].sort(), [...src].sort(), "원소가 달라졌다");
  }
  assert.deepEqual(src, copy, "원본이 바뀌었다");
});

test("선택지 차례는 늘 1~4의 순열이다", () => {
  for (let i = 0; i < 200; i++) {
    const p = choicePermutation();
    assert.deepEqual([...p].sort(), [1, 2, 3, 4], `순열이 아니다: ${p}`);
  }
});

test("섞기가 한 자리에 고정되지 않는다", () => {
  // 20번 섞어서 첫 자리가 한 번도 안 바뀌면 섞고 있지 않은 것이다.
  const ids = ["q1", "q2", "q3", "q4", "q5"];
  const firsts = new Set();
  for (let i = 0; i < 50; i++) firsts.add(shuffled(ids)[0]);
  assert.ok(firsts.size > 1, `첫 문항이 늘 같다: ${[...firsts]}`);
});

test("응시마다 섞기 정보를 만든다", () => {
  const ids = ["q1", "q2", "q3", "q4", "q5"];
  const { questionOrder, choiceOrder } = makeAttemptOrder(ids);
  assert.deepEqual([...questionOrder].sort(), [...ids].sort());
  assert.deepEqual(Object.keys(choiceOrder).sort(), [...ids].sort());
  for (const id of ids) {
    assert.deepEqual([...choiceOrder[id]].sort(), [1, 2, 3, 4]);
  }
});

// 공고 2.2절 3번 — 응시 시작 조건
const S = new Date("2026-12-15T09:00:00Z"); // 시작
const E = new Date("2026-12-15T10:00:00Z"); // 종료

test("시작 전과 종료 뒤에는 응시를 시작할 수 없다 (공고 2.2절 3번)", () => {
  const base = { startsAt: S, endsAt: E, approvedCount: 5 };
  assert.match(
    startAttemptError({ ...base, now: new Date(S.getTime() - 1000) }) ?? "",
    /아직 시작하지 않은/,
  );
  assert.equal(startAttemptError({ ...base, now: S }), null, "시작 시각 정각은 된다");
  assert.equal(startAttemptError({ ...base, now: E }), null, "종료 시각 정각은 된다");
  assert.match(
    startAttemptError({ ...base, now: new Date(E.getTime() + 1000) }) ?? "",
    /이미 끝난/,
  );
});

test("승인한 문항이 5~20개일 때만 응시를 시작할 수 있다 (공고 2.2절 3번)", () => {
  const base = { now: new Date("2026-12-15T09:30:00Z"), startsAt: S, endsAt: E };
  assert.notEqual(startAttemptError({ ...base, approvedCount: 4 }), null, "4개는 막아야 한다");
  assert.equal(startAttemptError({ ...base, approvedCount: 5 }), null, "5개는 된다");
  assert.equal(startAttemptError({ ...base, approvedCount: 20 }), null, "20개는 된다");
  assert.notEqual(startAttemptError({ ...base, approvedCount: 21 }), null, "21개는 막아야 한다");
  assert.notEqual(startAttemptError({ ...base, approvedCount: 0 }), null, "0개는 막아야 한다");
});
