// lib/approval.ts 시험 — 공고 2.5절 3번의 네 가지 승인 조건.
//
// 실행: node --test tests/

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  SUPERLATIVES,
  approvalErrors,
  foundSuperlatives,
} from "../lib/approval.ts";

const SOURCE =
  "대한민국에서 가장 높은 산은 한라산으로, 높이는 1947미터이다. " +
  "두 번째는 지리산이며 1915미터이다.";

/** 모든 조건을 지키는 초안 */
function ok(extra = {}) {
  return {
    body: "대한민국에서 가장 높은 산은?",
    choices: ["한라산", "지리산", "설악산", "북한산"],
    criterion: "해발 높이 기준, 2026년 현재",
    evidence: "대한민국에서 가장 높은 산은 한라산으로, 높이는 1947미터이다.",
    evidenceSource: "국토지리정보원 2026년 자료",
    ...extra,
  };
}

test("조건을 모두 지킨 초안은 승인할 수 있다", () => {
  assert.deepEqual(approvalErrors(ok(), SOURCE), []);
});

// 가. 최상급 표현 → 판단 기준
test("최상급 표현 6개를 모두 찾아낸다 (공고 2.5절 3번 가)", () => {
  assert.deepEqual([...SUPERLATIVES], ["가장", "최초", "최고", "제일", "최대", "최소"]);
  for (const w of SUPERLATIVES) {
    assert.deepEqual(foundSuperlatives(`이것은 ${w} 큰 것인가?`), [w], `찾지 못함: ${w}`);
  }
});

test("최상급 표현이 있는데 판단 기준이 비면 승인을 막는다", () => {
  for (const w of SUPERLATIVES) {
    const errs = approvalErrors(
      ok({ body: `한국에서 ${w} 높은 산은?`, criterion: "" }),
      SOURCE,
    );
    assert.ok(
      errs.some((e) => e.includes("판단 기준")),
      `${w} 인데 막지 않았다: ${JSON.stringify(errs)}`,
    );
  }
});

test("판단 기준이 공백뿐이어도 비어 있는 것으로 본다", () => {
  const errs = approvalErrors(ok({ criterion: "   \n\t " }), SOURCE);
  assert.ok(errs.some((e) => e.includes("판단 기준")));
});

test("최상급 표현이 없으면 판단 기준이 없어도 승인할 수 있다", () => {
  const errs = approvalErrors(
    ok({ body: "한라산의 높이는 몇 미터인가?", criterion: "" }),
    SOURCE,
  );
  assert.deepEqual(errs, []);
});

// 나. 근거 문장이 자료에 그대로 있어야 함
test("근거 문장이 자료에 없으면 승인을 막는다 (공고 2.5절 3번 나)", () => {
  const errs = approvalErrors(
    ok({ evidence: "백두산이 가장 높은 산이다." }),
    SOURCE,
  );
  assert.ok(errs.some((e) => e.includes("그대로 들어 있지 않습니다")), JSON.stringify(errs));
});

test("근거 문장이 비면 승인을 막는다", () => {
  const errs = approvalErrors(ok({ evidence: "" }), SOURCE);
  assert.ok(errs.some((e) => e.includes("근거 문장이 비었습니다")));
});

test("자료가 비면 승인을 막는다", () => {
  const errs = approvalErrors(ok(), "");
  assert.ok(errs.some((e) => e.includes("대회 자료가 비어")));
  const errs2 = approvalErrors(ok(), null);
  assert.ok(errs2.some((e) => e.includes("대회 자료가 비어")));
});

test("공백 모양만 다른 근거 문장은 같은 것으로 본다", () => {
  const errs = approvalErrors(
    ok({ evidence: "대한민국에서  가장 높은\n산은 한라산으로, 높이는 1947미터이다." }),
    SOURCE,
  );
  assert.deepEqual(errs, []);
});

test("자료의 일부만 따온 근거 문장도 자료에 있으면 통과한다", () => {
  const errs = approvalErrors(ok({ evidence: "높이는 1947미터이다." }), SOURCE);
  assert.deepEqual(errs, []);
});

// 다. 근거의 출처
test("근거의 출처가 비면 승인을 막는다 (공고 2.5절 3번 다)", () => {
  for (const v of ["", "   ", null]) {
    const errs = approvalErrors(ok({ evidenceSource: v }), SOURCE);
    assert.ok(
      errs.some((e) => e.includes("근거의 출처")),
      `값 ${JSON.stringify(v)} 인데 막지 않았다`,
    );
  }
});

// 라. 선택지 4개가 서로 달라야 함
test("같은 선택지가 있으면 승인을 막는다 (공고 2.5절 3번 라)", () => {
  const errs = approvalErrors(
    ok({ choices: ["한라산", "지리산", "한라산", "북한산"] }),
    SOURCE,
  );
  assert.ok(errs.some((e) => e.includes("서로 달라야")), JSON.stringify(errs));
});

test("공백 모양만 다른 선택지도 같은 것으로 본다", () => {
  const errs = approvalErrors(
    ok({ choices: ["한라산", " 한라산 ", "설악산", "북한산"] }),
    SOURCE,
  );
  assert.ok(errs.some((e) => e.includes("서로 달라야")));
});

test("빈 선택지가 있으면 승인을 막는다", () => {
  const errs = approvalErrors(
    ok({ choices: ["한라산", "", "설악산", "북한산"] }),
    SOURCE,
  );
  assert.ok(errs.some((e) => e.includes("빈 선택지")));
});

test("선택지가 4개가 아니면 승인을 막는다", () => {
  const errs = approvalErrors(ok({ choices: ["가", "나", "다"] }), SOURCE);
  assert.ok(errs.some((e) => e.includes("4개")));
});

// 여러 조건을 한꺼번에 어긴 경우
test("어긴 조건을 모두 알려 준다", () => {
  const errs = approvalErrors(
    {
      body: "가장 높은 산은?",
      choices: ["가", "가", "나", "다"],
      criterion: "",
      evidence: "자료에 없는 문장",
      evidenceSource: "",
    },
    SOURCE,
  );
  assert.equal(errs.length, 4, JSON.stringify(errs));
});
