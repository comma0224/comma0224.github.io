import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 이름표 + 칸(금액 칸·고르기 등 아무거나) — label 로 감싸 이름표를 누르면 칸으로 */
export function Labeled({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-tight text-sm", className)}>
      <span className="font-medium">{label}</span>
      {children}
    </label>
  );
}

/** 이름표 칸들 — 놓인 칸이 넓으면(@md) 두 줄 */
export function FieldGrid({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <div className="grid gap-group @md:grid-cols-2">{children}</div>
    </div>
  );
}
