// AI 초안 로직 시험 (공고 2.5절 1번, 3.1.1항 기본 기능 ⑧).
//
// 네트워크를 타지 않는다. 모델이 돌려줄 법한 글을 그대로 넣어 본다.

import assert from "node:assert/strict";
import test from "node:test";

import {
  anchorEvidence,
  buildPrompt,
  extractJson,
  parseDrafts,
  sentences,
} from "../lib/ai/draft.ts";

const 자료 = [
  "한강은 길이가 494km 이다.",
  "서울의 인구는 2024년 기준 약 937만 명이다.",
  "낙동강은 남한에서 가장 긴 강으로 길이가 510km 이다.",
].join("\n");

function 답(questions) {
  return JSON.stringify({ questions });
}

const 온전한문항 = {
  body: "한강의 길이는?",
  choices: ["494km", "510km", "400km", "600km"],
  correct: 1,
  criterion: "",
  evidence: "한강은 길이가 494km 이다.",
  evidence_source: "대회 자료",
};

test("buildPrompt 는 자료를 그대로 담는다", () => {
  const p = buildPrompt(자료, 3);
  assert.ok(p.includes(자료));
  assert.ok(p.includes("3개"));
  assert.ok(p.includes("글자 그대로"));
});

test("extractJson 은 코드 울타리를 걷어낸다", () => {
  assert.equal(extractJson('```json\n{"a":1}\n```'), '{"a":1}');
  assert.equal(extractJson('여기 있습니다: {"a":1} 끝'), '{"a":1}');
  assert.equal(extractJson('{"a":1}'), '{"a":1}');
});

test("extractJson 은 JSON 이 없으면 null 이다", () => {
  assert.equal(extractJson("죄송합니다. 만들 수 없습니다."), null);
  assert.equal(extractJson(""), null);
});

test("sentences 는 자료를 문장으로 쪼갠다", () => {
  const s = sentences(자료);
  assert.equal(s.length, 3);
  assert.ok(s[0].startsWith("한강은"));
});

test("근거 문장이 자료에 그대로 있으면 그대로 둔다", () => {
  assert.equal(
    anchorEvidence("한강은 길이가 494km 이다.", 자료),
    "한강은 길이가 494km 이다.",
  );
});

test("근거 문장을 고쳐 썼으면 자료의 가장 가까운 문장으로 바꾼다", () => {
  // 모델이 요약해 버린 경우. 이대로 두면 승인이 막힌다(공고 2.5절 3번).
  const 고친것 = anchorEvidence("한강 길이 494km", 자료);
  assert.equal(고친것, "한강은 길이가 494km 이다.");
});

test("자료와 전혀 겹치지 않는 근거는 빈 문자열이 된다", () => {
  // 빈 문자열이면 lib/approval.ts 가 승인을 막는다. 지어낸 근거를 통과시키지 않는다.
  assert.equal(anchorEvidence("바나나는 노랗다", 자료), "");
});

test("온전한 답은 초안이 된다", () => {
  const drafts = parseDrafts(답([온전한문항]), 자료);
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].body, "한강의 길이는?");
  assert.equal(drafts[0].choices.length, 4);
  assert.equal(drafts[0].correct, 1);
  assert.equal(drafts[0].evidence, "한강은 길이가 494km 이다.");
  assert.equal(drafts[0].evidenceSource, "대회 자료");
});

test("코드 울타리로 감싼 답도 읽는다", () => {
  const drafts = parseDrafts("```json\n" + 답([온전한문항]) + "\n```", 자료);
  assert.equal(drafts.length, 1);
});

test("questions 없이 배열만 보내도 읽는다", () => {
  const drafts = parseDrafts(JSON.stringify([온전한문항]), 자료);
  assert.equal(drafts.length, 1);
});

test("선택지가 4개가 아니면 버린다", () => {
  const drafts = parseDrafts(
    답([{ ...온전한문항, choices: ["가", "나", "다"] }]),
    자료,
  );
  assert.equal(drafts.length, 0);
});

test("빈 선택지가 있으면 버린다", () => {
  const drafts = parseDrafts(
    답([{ ...온전한문항, choices: ["가", "", "다", "라"] }]),
    자료,
  );
  assert.equal(drafts.length, 0);
});

test("정답 번호가 1~4 밖이면 버린다", () => {
  for (const correct of [0, 5, -1, 1.5, "둘", null]) {
    const drafts = parseDrafts(답([{ ...온전한문항, correct }]), 자료);
    assert.equal(drafts.length, 0, `correct=${correct}`);
  }
});

test("본문이 비면 버린다", () => {
  const drafts = parseDrafts(답([{ ...온전한문항, body: "   " }]), 자료);
  assert.equal(drafts.length, 0);
});

test("쓸 만한 것만 골라 남긴다", () => {
  const drafts = parseDrafts(
    답([온전한문항, { ...온전한문항, choices: ["가"] }, { ...온전한문항, body: "" }]),
    자료,
  );
  assert.equal(drafts.length, 1);
});

test("JSON 이 깨졌으면 빈 배열이다", () => {
  assert.deepEqual(parseDrafts('{"questions": [', 자료), []);
  assert.deepEqual(parseDrafts("만들 수 없습니다", 자료), []);
  assert.deepEqual(parseDrafts("", 자료), []);
});

test("최상급 문항의 판단 기준이 비어 있어도 초안은 만들어진다", () => {
  // 공고 2.5절 3번은 「승인」을 막는 규칙이다. 초안 만들기를 막는 규칙이 아니다.
  // 승인은 lib/approval.ts 가 막는다 (tests/approval.test.mjs).
  const drafts = parseDrafts(
    답([
      {
        ...온전한문항,
        body: "남한에서 가장 긴 강은?",
        criterion: "",
        evidence: "낙동강은 남한에서 가장 긴 강으로 길이가 510km 이다.",
      },
    ]),
    자료,
  );
  assert.equal(drafts.length, 1);
  assert.equal(drafts[0].criterion, "");
});

test("출처가 비면 「대회 자료」로 채운다", () => {
  const drafts = parseDrafts(답([{ ...온전한문항, evidence_source: "" }]), 자료);
  assert.equal(drafts[0].evidenceSource, "대회 자료");
});
