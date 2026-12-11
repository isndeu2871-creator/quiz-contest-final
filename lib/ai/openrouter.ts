import "server-only";

import { buildPrompt, parseDrafts, type AiDraft } from "@/lib/ai/draft";

// 오픈라우터 호출 (공고 2.5절 1번, 3.1.1항 기본 기능 ⑧).
//
// 키를 왜 여기서만 읽는가 —
// 공고 2.7.1항: 「오픈라우터 키, secret 키, DB 비밀번호는 브라우저로 내려보내지
// 말아야 함」. 이 파일은 "server-only" 를 import 하므로 클라이언트 컴포넌트가
// 실수로 가져오면 빌드가 실패한다. 이름에 NEXT_PUBLIC_ 을 붙이지 않는다.
//
// 실패를 왜 값으로 돌려주는가 —
// 공고 2.5절 2번: 「AI 호출이 실패하면 그 사실을 알리고 (손으로 넣는) 칸으로
// 문항을 등록하게 함」. 예외를 던지면 화면이 깨져 그 안내를 못 한다.
// 그래서 어떤 실패든 { ok: false, why } 로 돌려준다.

export type DraftResult =
  | { ok: true; drafts: AiDraft[] }
  | { ok: false; why: string };

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-4o-mini";
const TIMEOUT_MS = 45_000;

/** 자료가 아주 길면 앞부분만 보낸다. 근거 문장 대조는 보낸 범위 안에서 한다. */
const MAX_SOURCE = 12_000;

export async function requestDrafts(
  sourceText: string,
  howMany = 3,
): Promise<DraftResult> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || !key.trim()) {
    return { ok: false, why: "AI 키가 설정되어 있지 않습니다." };
  }

  const source = sourceText.slice(0, MAX_SOURCE);
  const model = process.env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [{ role: "user", content: buildPrompt(source, howMany) }],
      }),
    });
  } catch (e) {
    const aborted = e instanceof Error && e.name === "AbortError";
    return {
      ok: false,
      why: aborted
        ? `AI 응답이 ${TIMEOUT_MS / 1000}초 안에 오지 않았습니다.`
        : "AI 서버에 닿지 못했습니다.",
    };
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    // 본문에 키가 섞여 나올 일은 없지만, 그대로 흘리지 않고 길이를 자른다.
    let detail = "";
    try {
      detail = (await res.text()).slice(0, 200);
    } catch {
      detail = "";
    }
    return {
      ok: false,
      why: `AI 서버가 ${res.status} 로 답했습니다.${detail ? ` (${detail})` : ""}`,
    };
  }

  let reply = "";
  try {
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    reply = json.choices?.[0]?.message?.content ?? "";
  } catch {
    return { ok: false, why: "AI 응답을 읽지 못했습니다." };
  }

  if (!reply.trim()) return { ok: false, why: "AI 가 빈 답을 보냈습니다." };

  const drafts = parseDrafts(reply, source);
  if (drafts.length === 0) {
    return { ok: false, why: "AI 응답에서 쓸 수 있는 문항을 찾지 못했습니다." };
  }

  return { ok: true, drafts };
}
