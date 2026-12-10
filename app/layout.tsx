import type { Metadata } from "next";
import "./globals.css";
import SiteFooter from "./site-footer";
import SiteHeader from "./site-header";

// 모든 화면을 요청마다 서버에서 새로 만든다.
// 빌드 때 미리 만들어 두면 정답 공개 시각이 지났는지, 보는 사람이 누구인지가
// 화면에 반영되지 않는다 (공고 2.2절 5번 「시간은 서버 시각을 기준으로 함」,
// 공고 2.3절 1번·3번). next.config.ts 의 cacheComponents: false 와 짝이다.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "공정한 온라인 퀴즈 대회",
  description: "기말 과제 — 공정한 온라인 퀴즈 대회 웹 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        {/*
          공고 2.6.9항: build-sha 와 submitter 는 화면 아래쪽에 두고,
          로그인하지 않은 첫 화면에도 보여야 한다.
          루트 레이아웃에 두어 모든 화면에 나오게 한다.
        */}
        <SiteFooter />
      </body>
    </html>
  );
}
