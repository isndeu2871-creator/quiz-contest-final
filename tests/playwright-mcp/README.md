# Playwright MCP 로 배포 앱 시험하기

공고 3.3절 4번 ①「Playwright MCP 로 배포 앱의 기능을 시험한 대화 화면」을 위한 도구다.

## 왜 이 폴더가 있나

클로드 데스크톱 앱의 세션은 켜질 때 쓸 도구 목록을 정하고 그 뒤로 바꾸지 않는다.
저장소 맨 위에 `.mcp.json` 을 만든 뒤에도, 이미 켜져 있던 세션에는 Playwright MCP 가
붙지 않았다. 그래서 MCP 서버를 stdio 로 직접 띄워 JSON-RPC 로 부르는 방식을 썼다.

새 세션을 열면 `.mcp.json` 이 읽혀 Playwright 도구가 네이티브로 붙으므로,
그쪽이 더 간단하다. 이 폴더는 그게 안 될 때를 위한 것이다.

## 쓰는 법

`step.json` 에 부를 도구를 적고 (`"list"` 라고만 적으면 도구 목록을 받는다),

```
node tests/playwright-mcp/run-mcp.mjs tests/playwright-mcp/step.json
```

클로드의 Bash 도구는 샌드박스가 브라우저 실행을 막는다(`Permission denied`).
사용자 터미널에서 돌려야 한다.

브라우저가 없다고 하면 아래로 받는다.

```
npx -y @playwright/mcp install-browser chrome-for-testing
```

## 2026-12-11 에 확인한 것

배포 앱 `https://quiz-contest-final-ten.vercel.app`, `build-sha` = `5aa6021`.
공고 2.6.11항의 표지 점검 코드를 그대로 `browser_evaluate` 로 돌렸다.

| 화면 | 결과 |
|---|---|
| `/` | `contest-link` 5개, `build-sha` `5aa6021`, `submitter` `1972 임유주`, 쪽 나누기 없음 |
| `/login` | `login-email`, `login-password`, `login-submit`, `login-github` 모두 있음 |
| `/contests/<id>` (익명) | `leaderboard-link` 만. 출제자·응시자 전용 표지 0개 |
| `/contests/<id>/leaderboard` (익명) | `rank` 1,1,3 · `score` 5,5,3 · `elapsed` 50,50,71 — 모두 숫자만. 이메일 없음 |

네 화면 모두 ②「공고에 없는 이름(오타 의심)」이 0개였다.

로그인은 하지 않았다. 로그인해야 보이는 화면(응시, 내 답안, 출제자 화면)은
이 시험에 들어 있지 않다.
