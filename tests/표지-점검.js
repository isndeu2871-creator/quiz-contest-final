// 공고 2.6.11항의 점검 코드. 브라우저 개발자 도구 Console 에 붙여 넣어 쓴다.
//
// 로그인이 필요한 화면은 Playwright 로 자동 확인할 수 없어(비밀번호를 쓰지 않기로 함)
// 사람이 로그인한 채 이 코드를 돌린다.
//
// 화면마다 "이 화면에 있어야 할 표지"가 다르므로, ①에 나온 목록을
// 아래 WHERE 표와 맞춰 본다. ②가 0개여야 오타가 없는 것이다.
//
// WHERE — 어느 화면에 어느 표지가 있어야 하는가 (코드에서 뽑음)
//   첫 화면            contest-link, contest-new(출제자), build-sha, submitter, logout
//   /login             login-email, login-password, login-submit, login-github
//   /contests/new      contest-title, contest-starts, contest-ends, contest-save, result
//   대회 화면(출제자)   source-text, source-save, ai-draft, question-body,
//                      question-choice-1~4, question-correct, question-save,
//                      question-criterion, question-evidence, question-evidence-source,
//                      question-approve(초안이 있을 때만), result,
//                      leaderboard-link, leave-count(응시자가 있을 때만)
//   대회 화면(응시자)   start-attempt 또는 이어 풀기 링크, my-answers-link, leaderboard-link, leave-count
//   응시 화면          attempt-question, answer-choice, submit-answers, result, my-answers-link
//   내 답안 화면        my-answers, my-score, my-answer-row, my-choice, correct-choice(정답 공개 뒤)
//   순위표             leaderboard-row, rank, name, score, elapsed
//   모든 화면           build-sha, submitter

(() => {
  const ALL = ['login-email', 'login-password', 'login-submit', 'login-github', 'logout',
    'contest-title', 'contest-starts', 'contest-ends', 'contest-save', 'contest-new',
    'question-body', 'question-choice-1', 'question-choice-2', 'question-choice-3',
    'question-choice-4', 'question-correct', 'question-save', 'source-text', 'source-save',
    'ai-draft', 'question-criterion', 'question-evidence', 'question-evidence-source',
    'question-approve', 'contest-link', 'start-attempt', 'attempt-question', 'answer-choice',
    'leave-count', 'submit-answers', 'result', 'my-answers', 'my-score', 'my-answer-row',
    'my-choice', 'correct-choice', 'my-answers-link', 'leaderboard-row', 'rank', 'name',
    'score', 'elapsed', 'leaderboard-link', 'build-sha', 'submitter'];

  const here = [...new Set([...document.querySelectorAll('[data-testid]')]
    .map((e) => e.getAttribute('data-testid')))];
  const ok = ALL.filter((t) => here.includes(t));
  const bad = here.filter((t) => !ALL.includes(t));
  const sha = document.querySelector('[data-testid="build-sha"]');

  console.log(
    `주소: ${location.pathname}\n`
    + `build-sha: ${sha ? sha.textContent.trim() : '★ 없음'}\n`
    + `① 이 화면에 있는 공고 표지 ${ok.length}개: ${ok.join(', ') || '없음'}\n`
    + `② 공고에 없는 이름(오타 의심) ${bad.length}개: ${bad.join(', ') || '없음'}\n`
    + '이 화면에 있어야 할 표지가 ①에 모두 있는지 위 WHERE 표와 비교해 확인함',
  );
})();
