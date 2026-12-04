import type { NextConfig } from "next";

// GitHub Pages 는 파일만 주는 곳이라 모든 화면을 빌드 때 HTML 로 굽는다(output: export → out/).
// 주소 끝에 / 를 붙여 /calculator/index.html 로 만든다 — Pages 가 /calculator 를 그 폴더의 index.html 로 연다
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true }, // 그림 크기 바꾸기 서버가 없다
  poweredByHeader: false,
  turbopack: {
    // curlconverter 는 브라우저에선 web-tree-sitter(wasm)를 쓰는데, 화면을 미리 굽는 서버 빌드가 node 판(tree-sitter 애드온)을 찾아 멈춘다 — 서버에선 쓰지 않아 빈 모듈로
    resolveAlias: {
      "tree-sitter": "./src/lib/stub/empty.ts",
      "tree-sitter-bash": "./src/lib/stub/empty.ts",
      // web-tree-sitter 는 node 일 때만 fs 를 쓴다(브라우저에선 fetch) — 브라우저 빌드가 fs 를 찾지 않게
      fs: { browser: "./src/lib/stub/empty.ts" },
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
