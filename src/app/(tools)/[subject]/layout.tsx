import "katex/dist/katex.min.css";
import type { ReactNode } from "react";

// 학습 과목 화면 — 수학 과목 설명·문제의 수식(미리 그린 KaTeX HTML)이 쓰는 글꼴·모양
export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
