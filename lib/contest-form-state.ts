// 대회 개최 양식의 상태.
//
// 왜 서버 동작 파일에서 떼어 놓는가 —
// "use server" 파일은 async 함수만 내보낼 수 있다.
// 거기서 값(상수)을 내보내면 클라이언트가 가져갈 때 서버 참조로 바뀌고,
// 양식을 제출할 때 그 값을 서버로 되돌려 보내다가 깨진다.
//
// 실제로 깨진 것을 확인한 판: 커밋 e07d765
//   배포 앱에서 contest-save 를 누르자 POST / → HTTP 500,
//   브라우저 콘솔에 React error #441.
//
// 그래서 타입과 초깃값은 "use server" 가 없는 이 파일에 둔다.

export type ContestFormState = { result: string };

export const emptyContestFormState: ContestFormState = { result: "" };

// 공고 2.6.8항: result 의 첫 낱말은 「제출」·「지각」·「막힘」·「실패」 중 하나다.
// 공고 2.4절: 금지한 동작은 「막힘」으로 알린다.
export function blocked(why: string): ContestFormState {
  return { result: `막힘 — ${why}` };
}
