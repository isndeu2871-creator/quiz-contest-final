---
description: 키가 코드나 커밋 기록에 들어갔는지 전체 이력에서 점검한다 (공고 3.2절 3번, 총점 -5점·되돌릴 수 없음)
allowed-tools: Bash, Grep, Read
---

# 키 유출 점검 (공고 3.2절 3번)

공고 3.2절 3번: secret 키·AI 키·DB 비밀번호를 코드나 깃허브(**커밋 기록 포함**)에 올리면
**총점 5점 감점이며 되돌릴 수 없다.** 커밋 전마다 돌릴 것.

## 할 일

1. 작업 트리와 **전체 커밋 이력**을 모두 본다. 현재 파일만 보면 놓친다.

```bash
git rev-list --all | while read c; do
  git grep -I -n -E 'sk-or-v1-|service_role|eyJhbGciOiJ[A-Za-z0-9_-]{10,}|SUPABASE_SECRET|OPENROUTER_API_KEY *=|postgres(ql)?://[^ ]*:[^ ]*@' "$c" -- 2>/dev/null
done | sort -u
```

2. 걸린 줄마다 **실제 키인지 규칙을 설명하는 글인지** 구분한다. 공고 원문과 문서의 설명 문장은 키가 아니다.
3. `.env.local`이 무시되는지 확인한다.

```bash
git check-ignore -v .env.local ; git ls-files | grep -E '\.env' || echo '추적되는 .env 파일 없음'
```

4. 클라이언트 번들에 서버 전용 값이 섞였는지 본다.

```bash
grep -rln "SUPABASE_SECRET\|OPENROUTER_API_KEY" app/ components/ lib/ 2>/dev/null \
  | xargs -r grep -l "'use client'" 2>/dev/null
```

## 보고 규칙

- 실제 키를 찾았으면 **값을 출력하지 말고** 파일·커밋·줄만 보고한다.
- 찾은 경우 가장 먼저 알린다. 이미 푸시됐다면 커밋 기록에서 지워도 공고 3.2절 3번은 「한 번이라도 들어가면」이라 적었으므로, 교수님께 알릴지 사용자에게 묻는다.
- 아무것도 못 찾았으면 「탐지된 키 없음」이라고 쓰고, **어떤 패턴으로 찾았는지** 함께 적는다.
