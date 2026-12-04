import type { CSSProperties, InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type RangeSize = "sm" | "md" | "lg";

const sizeClass: Record<RangeSize, string> = { sm: "h-7", md: "h-9", lg: "h-11" };

/** 범위 막대(옛 사이트 모양 — 사용자 11-18) — 모양은 globals.css `.range`. 채운 비율이 value 기준이라 value + onChange 로 쓴다 */
export function Range({ size = "md", className, min = 0, max = 100, value, style, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "type"> & { size?: RangeSize }) {
  const lo = Number(min);
  const span = Number(max) - lo || 1;
  const fill = Math.min(100, Math.max(0, ((Number(value ?? lo) - lo) / span) * 100));
  return (
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      className={cn("range", sizeClass[size], className)}
      style={{ ...style, "--range-fill": `${fill}%` } as CSSProperties}
      {...props}
    />
  );
}
