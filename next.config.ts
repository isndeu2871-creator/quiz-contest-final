import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components 와 Partial Prefetching 을 끈다.
  //
  // 까닭: 이 앱은 화면에 보여도 되는 것이 "지금 시각"과 "보는 사람"에 따라
  // 달라진다.
  //   - 공고 2.3절 1번: 정답 공개 시각 전에는 출제자 말고 누구도 정답을 볼 수 없음
  //   - 공고 2.2절 5번: 시간은 서버 시각을 기준으로 함
  //   - 공고 2.3절 3번: 다른 응시자의 답안은 볼 수 없음
  // 캐시된 화면이 다시 쓰이면 정답 공개 시각 전의 화면과 뒤의 화면,
  // 혹은 다른 사람의 화면이 섞일 수 있다. 성능보다 이 규칙이 먼저다.
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
