import type { ReactNode } from "react";

/** 두 칸 나란히(PC) · 위아래(휴대폰) — 입력 | 결과 */
export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid gap-group md:grid-cols-2">{children}</div>;
}
