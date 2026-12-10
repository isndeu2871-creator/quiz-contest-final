import "server-only";

// 환경 변수를 한 곳에서만 읽는다.
// NEXT_PUBLIC_ 이 붙지 않은 값(SUPABASE_SECRET_KEY)은 서버에서만 읽힌다.
// 이 파일은 "server-only" 를 import 하므로, 클라이언트 컴포넌트가 실수로
// 이 파일을 가져오면 빌드가 실패한다. (공고 3.2절 3번 대비)

function need(name: string, value: string | undefined): string {
  if (!value || value.trim() === "" || value.includes("여기에_붙여넣기")) {
    throw new Error(
      `환경 변수 ${name} 이 비어 있다. .env.local 과 Vercel 환경 변수를 확인하라.`,
    );
  }
  return value;
}

export function supabaseUrl(): string {
  return need("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function publishableKey(): string {
  return need(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export function secretKey(): string {
  return need("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY);
}
