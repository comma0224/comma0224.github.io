"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * 인증번호 칸(가운데) — 실제 입력은 안 보이는 input 하나가 받고, 칸들은 그 값을 그리기만 한다.
 * 붙여넣기·휴대폰 문자 번호 자동 채우기(one-time-code)·지우기가 input 기본 동작 그대로 되고, 칸 사이 포커스를 옮기는 코드가 없다
 */
export function CodeInput({ id, value, onChange, onComplete, length = 6, disabled, autoFocus }: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  /** 칸을 다 채우면(자동 제출) */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="relative mx-auto w-fit">
      <input
        id={id}
        value={value}
        onChange={(e) => {
          const next = e.target.value.replace(/\D/g, "").slice(0, length);
          onChange(next);
          if (next.length === length && next !== value) onComplete?.(next);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={length}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={`인증번호 ${length}자리`}
        className="absolute inset-0 size-full cursor-text opacity-0 disabled:cursor-not-allowed"
      />
      <div className="flex gap-inline" aria-hidden>
        {Array.from({ length }, (_, i) => {
          const current = focused && (i === value.length || (i === length - 1 && value.length === length));
          return (
            <span
              key={i}
              className={cn(
                "flex h-12 w-11 items-center justify-center rounded-md border bg-background font-mono text-xl font-semibold transition-colors",
                current ? "border-ring ring-3 ring-ring/50" : value[i] ? "border-foreground/60" : "border-input",
                disabled && "bg-muted text-disabled-foreground",
              )}
            >
              {value[i] ?? ""}
            </span>
          );
        })}
      </div>
    </div>
  );
}
