import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "리뷰킷 — 리뷰 3분, 상세페이지 카피 10초",
  description:
    "스마트스토어·쿠팡 셀러를 위한 리뷰 분석 + 상세페이지 카피 생성기. 리뷰를 붙여넣으면 긍정 소구점 TOP 5, 불만 방어 논리, 헤드라인·특장점·FAQ 카피가 10초 만에 나옵니다.",
  keywords: ["리뷰 분석", "상세페이지 카피", "스마트스토어", "쿠팡 셀러", "AI 카피라이팅", "셀러 SaaS"],
  openGraph: {
    title: "리뷰킷 — 리뷰 3분, 상세페이지 카피 10초",
    description:
      "리뷰를 붙여넣으면 팔리는 상세페이지 카피가 나옵니다. 긍정 소구점 TOP 5 · 방어 논리 · 헤드라인·특장점·FAQ 자동 생성.",
    type: "website",
    locale: "ko_KR",
    siteName: "리뷰킷 ReviewKit",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
