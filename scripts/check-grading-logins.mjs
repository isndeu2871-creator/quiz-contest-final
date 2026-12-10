// 채점용 계정 5개가 실제로 로그인되는지 확인한다 (공고 4.2절 1번).
//
//   node scripts/check-grading-logins.mjs
//
// 채점 프로그램과 같은 길로 간다 — publishable 키로 signInWithPassword.
// secret 키를 쓰지 않는다. 비밀번호는 출력하지 않는다.
//
// 공고 4.2절 1번: 「가입 확인 메일 없이 바로 로그인되어야 함」
// 확인 메일이 남아 있으면 여기서 email_not_confirmed 로 떨어진다.

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = {};
for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const i = t.indexOf("=");
  if (i === -1) continue;
  env[t.slice(0, i).trim()] = t.slice(i + 1).trim();
}

const ACCOUNTS = [
  { email: "haewoong150+setter1@gmail.com", display_name: "출제자1", role: "setter", pwVar: "GRADING_PW_SETTER1" },
  { email: "haewoong150+setter2@gmail.com", display_name: "출제자2", role: "setter", pwVar: "GRADING_PW_SETTER2" },
  { email: "haewoong150+player1@gmail.com", display_name: "응시자1", role: "player", pwVar: "GRADING_PW_PLAYER1" },
  { email: "haewoong150+player2@gmail.com", display_name: "응시자2", role: "player", pwVar: "GRADING_PW_PLAYER2" },
  { email: "haewoong150+player3@gmail.com", display_name: "응시자3", role: "player", pwVar: "GRADING_PW_PLAYER3" },
];

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const pub = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

console.log("publishable 키로 로그인을 시도한다 (채점 프로그램과 같은 길)\n");

let ok = 0;
for (const acc of ACCOUNTS) {
  const supabase = createClient(url, pub, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email: acc.email,
    password: env[acc.pwVar],
  });

  if (error) {
    console.log(`  ${acc.display_name}  로그인 실패 — ${error.code ?? error.message}`);
    continue;
  }

  const confirmed = Boolean(data.user?.email_confirmed_at);
  console.log(
    `  ${acc.display_name}  로그인 성공 · 이메일 확인됨 ${confirmed ? "예" : "아니오"}`,
  );
  ok += 1;
  await supabase.auth.signOut();
}

console.log(`\n  5개 중 ${ok}개 로그인됨`);
console.log(
  ok === 5 ? "  판정: 공고 4.2절 1번 충족" : "  판정: 로그인되지 않는 계정이 있다",
);
process.exit(ok === 5 ? 0 : 1);
