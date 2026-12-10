---
description: 공고 2.6절의 data-testid 45개가 코드에 다 있는지, 철자가 맞는지, 금지된 자리에 있지 않은지 점검한다
allowed-tools: Bash, Grep, Glob, Read
---

# 표지 점검 (공고 2.6절)

공고 3.2절 5번은 표지 철자가 틀리면 **채점 프로그램이 멈춰 그 뒤 항목이 전부 실패**한다고 적었다.
이 명령은 그 사고를 막기 위한 것이다.

## 할 일

1. 공고에서 표지 목록을 **기계로 추출한다.** 외우거나 다른 문서를 믿지 말 것.

```bash
python3 -I - <<'PY'
import re
spec = open('docs/기말_과제_공고_261204.md', encoding='utf-8').read()
ids = re.findall(r"'([^']+)'", re.search(r"const ALL = \[(.*?)\];", spec, re.S).group(1))
print(len(ids)); print('\n'.join(ids))
PY
```

2. 코드에서 쓰인 표지를 모아 위 목록과 **양방향**으로 비교한다.

```bash
grep -rhoP 'data-testid=["\x27\{]?\s*["\x27]?([a-z0-9-]+)' app/ components/ 2>/dev/null \
  | grep -oP '[a-z0-9-]+$' | sort -u
```

3. 세 가지를 보고한다.
   - **빠진 표지**: 공고에 있는데 코드에 없는 것
   - **오타 의심**: 코드에 있는데 공고 목록에 없는 것 (`question-unapprove`는 공고 2.6.5항이 허용한 예외)
   - **금지된 자리**: 아래를 각각 확인
     - `start-attempt`가 이어 풀기 단추에 붙어 있지 않은가 (공고 2.6.6항)
     - `question-approve`가 승인된 문항 카드에 남아 있지 않은가 (공고 2.6.5항)
     - `leave-count`가 응시자 화면에 붙어 있지 않은가 (`docs/PRD.md` 8장 D3)
     - `answer-choice`가 `attempt-question` **안**에 있는가 (공고 2.6.6항)
     - `correct-choice`가 정답 공개 시각 전에 렌더되지 않는가 (공고 2.6.7항)

## 보고 규칙

- 코드를 읽어 확인한 것은 「코드에서 확인」, 화면에서 확인한 것은 「화면에서 확인」으로 **구분해 적는다.**
- 화면에서 확인하지 않았으면 「화면 확인 미실행」이라고 적는다. 이 명령만으로는 채점 통과를 뜻하지 않는다 (공고 2.6.11항).
