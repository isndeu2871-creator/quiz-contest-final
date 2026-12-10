// 한국 시각(KST, UTC+09:00) 다루기.
//
// 왜 따로 두는가 — 공고 2.6.10항:
//   「배포한 앱의 서버가 시각 칸에 넣은 시각을 한국 시각으로 읽는지 확인해야 함」
//   채점 프로그램이 넣는 값은 둘 중 하나다.
//     - datetime-local 칸: "2026-12-15T09:00"        (오프셋 없음)
//     - 글 칸:             "2026-12-15T09:00:00+09:00" (오프셋 있음)
//
// 오프셋이 없는 값을 new Date(...) 에 그대로 넣으면 자바스크립트는 그것을
// "실행 중인 기계의 지역 시각"으로 읽는다. Vercel 서버는 UTC 이므로
// 09:00 이 UTC 09:00(= 한국 18:00)이 되어 9시간이 틀어진다.
// 그래서 오프셋이 없을 때만 +09:00 을 붙여 읽는다.
//
// 공고 2.2절 3번: 대회 길이는 6분 이상 24시간 이하.

export const KST = "Asia/Seoul";

export const MIN_CONTEST_MS = 6 * 60 * 1000; // 6분
export const MAX_CONTEST_MS = 24 * 60 * 60 * 1000; // 24시간

const NO_ZONE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?$/;
const HAS_ZONE = /(?:[Zz]|[+-]\d{2}:?\d{2})$/;

/**
 * 시각 칸의 값을 한국 시각으로 읽는다.
 * 읽을 수 없으면 null 을 돌려준다 (부르는 쪽이 「막힘」으로 처리한다).
 */
export function parseKstInput(raw: unknown): Date | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s) return null;

  // 오프셋이나 Z 가 이미 붙어 있으면 그 값을 믿는다.
  if (HAS_ZONE.test(s)) {
    const d = new Date(s);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  // 오프셋이 없으면 한국 시각으로 읽는다.
  const m = s.match(NO_ZONE);
  if (!m) return null;
  const d = new Date(`${m[1]}T${m[2]}:${m[3] ?? "00"}+09:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** 화면에 보일 한국 시각 글자. 서버에서만 부른다(클라이언트와 어긋나지 않게). */
export function formatKst(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("ko-KR", {
    timeZone: KST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

/** 공고 2.2절 3번의 길이 제한을 지키는지. 지키면 null, 아니면 까닭. */
export function contestLengthError(starts: Date, ends: Date): string | null {
  const ms = ends.getTime() - starts.getTime();
  if (ms < MIN_CONTEST_MS) return "대회 길이가 6분보다 짧습니다.";
  if (ms > MAX_CONTEST_MS) return "대회 길이가 24시간보다 깁니다.";
  return null;
}

/** 서버 시각 기준의 대회 상태. 공고 2.6.1항: 시작 전·진행 중·끝난 대회를 모두 보여 줌. */
export type ContestPhase = "시작 전" | "진행 중" | "끝남";

export function contestPhase(startsAt: string, endsAt: string, now: Date): ContestPhase {
  const t = now.getTime();
  if (t < new Date(startsAt).getTime()) return "시작 전";
  if (t <= new Date(endsAt).getTime()) return "진행 중";
  return "끝남";
}
