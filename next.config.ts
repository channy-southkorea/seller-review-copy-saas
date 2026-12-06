import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // 로컬 검증 시 빌드 산출물 경로를 바꿀 수 있게 합니다(기본값 .next).
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
