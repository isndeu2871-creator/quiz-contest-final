import "server-only";

import { headers } from "next/headers";

/**
 * 지금 요청이 들어온 이 앱의 주소(오리진).
 *
 * 공고 2.6.2항: 깃허브 인증 뒤 **이 앱의 배포 주소로 복귀**해야 한다.
 *
 * 왜 요청 머리글에서 뽑는가
 *   - `VERCEL_URL` 은 배포마다 달라지는 주소라서(예: quiz-contest-final-abc123.vercel.app)
 *     채점자가 쓰는 고정 주소와 다르다. 그 주소로 돌아오면 「배포 주소로 복귀」가 아니다.
 *   - 머리글에서 뽑으면 채점자가 어느 주소로 들어왔든 그 주소로 되돌아온다.
 *     로컬(`localhost:3000`)에서도 따로 설정 없이 맞는다.
 *
 * Vercel 은 `x-forwarded-host` 와 `x-forwarded-proto` 를 채워 준다.
 * 이 값들은 Vercel 의 프록시가 덮어쓰므로 사용자가 마음대로 넣을 수 없다.
 */
export async function siteOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) throw new Error("요청에서 호스트를 찾지 못했습니다.");

  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");

  return `${proto}://${host}`;
}
