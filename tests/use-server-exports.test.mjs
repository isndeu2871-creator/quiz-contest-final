// "use server" 파일은 async 함수만 내보내야 한다.
//
// 왜 이 시험이 있는가 —
// app/actions/contests.ts 에서 상수(emptyContestFormState)를 함께 내보냈다가
// 배포 앱에서 대회 저장이 POST / → HTTP 500 으로 깨졌다 (커밋 e07d765,
// 브라우저 콘솔에 React error #441). npm run build 는 이것을 잡지 못했다.
// 그래서 빌드 대신 이 시험으로 막는다.
//
// 타입만 내보내는 것(export type / export interface)은 컴파일 때 지워지므로 괜찮다.
//
// 실행: node --test tests/

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SKIP = new Set(["node_modules", ".next", ".git", "docs", "report"]);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(name)) out.push(p);
  }
  return out;
}

function isUseServerFile(text) {
  // 파일 첫머리의 지시문만 본다 (주석과 빈 줄은 건너뛴다).
  const head = text.slice(0, 4000);
  return /^\s*(?:\/\/[^\n]*\n|\/\*[\s\S]*?\*\/\s*|\n)*["']use server["']/.test(head);
}

const files = walk(ROOT).filter((p) => isUseServerFile(readFileSync(p, "utf8")));

test('"use server" 파일을 적어도 하나는 찾았다', () => {
  // 이 시험이 아무것도 검사하지 않은 채 통과하는 일을 막는다.
  assert.ok(files.length > 0, "use server 파일을 하나도 찾지 못했다");
});

for (const file of files) {
  const rel = file.slice(ROOT.length).replace(/\\/g, "/");

  test(`${rel} 은 async 함수만 내보낸다`, () => {
    const text = readFileSync(file, "utf8");
    const bad = [];

    for (const line of text.split(/\r?\n/)) {
      const t = line.trim();
      if (!t.startsWith("export")) continue;

      // 타입만 내보내는 것은 컴파일 때 지워지므로 괜찮다.
      if (/^export\s+(type|interface)\b/.test(t)) continue;
      if (/^export\s+\{[^}]*\}\s*from\s/.test(t)) {
        bad.push(t);
        continue;
      }
      // 허용: export async function 이름(
      if (/^export\s+async\s+function\s+\w+\s*\(/.test(t)) continue;
      // 허용: export default async function
      if (/^export\s+default\s+async\s+function\b/.test(t)) continue;

      bad.push(t);
    }

    assert.deepEqual(
      bad,
      [],
      `${rel} 에서 async 함수가 아닌 것을 내보냈다. ` +
        `"use server" 파일은 async 함수만 내보낼 수 있다. ` +
        `타입과 상수는 다른 파일로 옮겨라.`,
    );
  });
}
