import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 상태 색은 comma.rest 디자인 안내($design '상태 색')와 같게 — 옅은 바탕 + 테두리 + 글자.
// Tailwind 는 글자 그대로 적힌 클래스만 만든다 — 이름을 이어 붙이지 않고 다 적는다
const tone = {
  danger: "border-danger-border bg-danger-soft text-danger",
  warning: "border-warning-border bg-warning-soft text-warning",
  info: "border-info-border bg-info-soft text-info",
};

/** 칸 안의 한 줄 안내 — 경고·오류처럼 그 자리에 계속 보여야 하는 것(지나가는 결과는 toast) */
export function Notice({ variant = "warning", children, className }: { variant?: keyof typeof tone; children: ReactNode; className?: string }) {
  return <p className={cn("rounded-md border px-[10px] py-[6px] text-sm", tone[variant], className)}>{children}</p>;
}
