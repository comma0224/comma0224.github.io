"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** 정수 칸 — 적는 동안엔 범위 안 값만 넘기고(지우고 다시 칠 수 있게), 칸을 떠나면 마지막으로 넘긴 값으로 되돌린다 */
export function IntInput({ value, onChange, min, max, className, ...props }: { value: number; onChange: (n: number) => void; min: number; max: number; className?: string; "aria-label"?: string }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Input
      inputMode="numeric"
      className={cn("h-8 w-20 text-right font-mono", className)}
      value={text ?? String(value)}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value);
        if (Number.isInteger(n) && n >= min && n <= max) onChange(n);
      }}
      onBlur={() => setText(null)}
      {...props}
    />
  );
}
