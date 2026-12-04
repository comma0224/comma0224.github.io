import type { NextConfig } from "next";

// GitHub Pages 는 파일만 주는 곳이라 모든 화면을 빌드 때 HTML 로 굽는다(output: export → out/).
// 주소 끝에 / 를 붙여 /calculator/index.html 로 만든다 — Pages 가 /calculator 를 그 폴더의 index.html 로 연다
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true }, // 그림 크기 바꾸기 서버가 없다
  poweredByHeader: false,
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
