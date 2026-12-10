// 채점용 계정 5개를 만든다 (공고 4.2절 1번).
//
//   node scripts/seed-grading-accounts.mjs
//
// 읽는 값 (.env.local)
//   NEXT_PUBLIC_SUPABASE_URL
//   SUPABASE_SECRET_KEY
//   GRADING_PW_SETTER1 / SETTER2 / PLAYER1 / PLAYER2 / PLAYER3
//     11/27 e-class 쪽지로 받은 비밀번호를 계정별로 넣는다.
//     5개가 모두 같은 비밀번호면 같은 값을 다섯 번 넣으면 된다.
//
// 비밀번호는 어디에도 출력하지 않는다.
//
// 공고 4.2절 1번이 요구하는 것
//   - 출제자 2(setter), 응시자 3(player)
//   - 이메일과 표시 이름은 공고의 표 그대로
//   - 가입 확인 메일 없이 바로 로그인되어야 함  → email_confirm: true
//   - DB 에 로그인 정보와 qz_profiles 의 행을 저장함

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

const URL_ = env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET = env.SUPABASE_SECRET_KEY;

if (!URL_ || !SECRET) {
  console.error("NEXT_PUBLIC_SUPABASE_URL 또는 SUPABASE_SECRET_KEY 가 비어 있다.");
  process.exit(1);
}

// 공고 4.2절 1번의 표. 이메일과 표시 이름은 한 글자도 바꾸지 않는다.
const ACCOUNTS = [
  { email: "haewoong150+setter1@gmail.com", display_name: "출제자1", role: "setter", pwVar: "GRADING_PW_SETTER1" },
  { email: "haewoong150+setter2@gmail.com", display_name: "출제자2", role: "setter", pwVar: "GRADING_PW_SETTER2" },
  { email: "haewoong150+player1@gmail.com", display_name: "응시자1", role: "player", pwVar: "GRADING_PW_PLAYER1" },
  { email: "haewoong150+player2@gmail.com", display_name: "응시자2", role: "player", pwVar: "GRADING_PW_PLAYER2" },
  { email: "haewoong150+player3@gmail.com", display_name: "응시자3", role: "player", pwVar: "GRADING_PW_PLAYER3" },
];

// 비밀번호가 다 채워졌는지 먼저 본다. 값은 출력하지 않는다.
const missing = ACCOUNTS.filter((a) => {
  const v = env[a.pwVar];
  return !v || v.includes("여기에_붙여넣기");
});
if (missing.length > 0) {
  console.error("아직 채워지지 않은 비밀번호가 있다. .env.local 을 확인하라.");
  for (const a of missing) console.error(`  ${a.pwVar}  (${a.display_name})`);
  process.exit(1);
}

const admin = createClient(URL_, SECRET, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// 이미 있는 사용자를 이메일로 찾는다.
async function findByEmail(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit;
    if (data.users.length < 200) return null;
  }
  return null;
}

console.log("채점용 계정 5개를 만든다 (공고 4.2절 1번)\n");

for (const acc of ACCOUNTS) {
  const password = env[acc.pwVar];
  const existing = await findByEmail(acc.email);
  let userId;

  if (existing) {
    const { data, error } = await admin.auth.admin.updateUserById(existing.id, {
      password,
      email_confirm: true,
    });
    if (error) {
      console.log(`  ${acc.email.padEnd(36)} 수정 실패: ${error.message}`);
      continue;
    }
    userId = data.user.id;
    console.log(`  ${acc.email.padEnd(36)} 이미 있음 → 비밀번호·확인 상태 갱신`);
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: acc.email,
      password,
      email_confirm: true, // 가입 확인 메일 없이 바로 로그인 (공고 4.2절 1번)
    });
    if (error) {
      console.log(`  ${acc.email.padEnd(36)} 만들기 실패: ${error.message}`);
      continue;
    }
    userId = data.user.id;
    console.log(`  ${acc.email.padEnd(36)} 새로 만듦`);
  }

  const { error: pErr } = await admin
    .from("qz_profiles")
    .upsert(
      { user_id: userId, display_name: acc.display_name, role: acc.role },
      { onConflict: "user_id" },
    );

  if (pErr) {
    console.log(`      qz_profiles 저장 실패: ${pErr.message}`);
  } else {
    console.log(`      qz_profiles  display_name=${acc.display_name}  role=${acc.role}`);
  }
}

// 저장된 결과를 다시 읽어 공고의 표와 맞는지 확인한다.
console.log("\n저장된 qz_profiles 를 다시 읽어 확인한다");
const { data: rows, error } = await admin
  .from("qz_profiles")
  .select("user_id, display_name, role")
  .order("display_name");

if (error) {
  console.log("  조회 실패:", error.message);
  process.exit(1);
}

for (const r of rows) console.log(`  ${r.display_name.padEnd(8)} ${r.role}`);

const setters = rows.filter((r) => r.role === "setter").length;
const players = rows.filter((r) => r.role === "player").length;
console.log(`\n  행 ${rows.length}개 — setter ${setters}, player ${players}`);
console.log(
  rows.length === 5 && setters === 2 && players === 3
    ? "  판정: 공고 4.2절 1번과 일치"
    : "  판정: 공고 4.2절 1번과 다르다",
);
