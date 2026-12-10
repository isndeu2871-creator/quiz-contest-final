import type { Metadata } from "next";
import "./globals.css";
import SiteFooter from "./site-footer";

export const metadata: Metadata = {
  title: "공정한 온라인 퀴즈 대회",
  description: "기말 과제 — 공정한 온라인 퀴즈 대회 웹 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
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
