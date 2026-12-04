"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** 적은 글자를 '#rrggbb' 로 — # 가 없어도, 세 자리(#abc)여도 받는다. 색이 아니면 null */
export function toHex(text: string): string | null {
  const t = text.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(t)) return `#${t}`;
  if (/^[0-9a-f]{3}$/.test(t)) return `#${[...t].map((c) => c + c).join("")}`;
  return null;
}

/** 색 칸 — 색 조각(누르면 브라우저의 색 고르기)과 HEX 값을 적는 칸. 값은 '#rrggbb'.
    HEX 칸은 다 적어 색이 됐을 때만 값을 바꾸고, 적다 만 글자는 칸을 떠나면 원래 값으로 돌아간다 */
export function ColorField({ value, onChange, label, disabled, className }: { value: string; onChange: (hex: string) => void; label: string; disabled?: boolean; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null); // 적는 중인 글자 — 적지 않을 땐 값 그대로 보인다
  return (
    <div className={cn("flex min-w-0 items-center gap-tight", className)}>
      <input
        type="color"
        aria-label={`${label} 색`}
        disabled={disabled}
        value={toHex(value) ?? "#000000"}
        onChange={(e) => onChange(e.target.value)}
        className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent disabled:cursor-not-allowed"
      />
      <Input
        aria-label={`${label} HEX`}
        disabled={disabled}
        className="min-w-0 flex-1 font-mono uppercase"
        maxLength={7}
        spellCheck={false}
        autoComplete="off"
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          const hex = toHex(e.target.value);
          if (hex) onChange(hex);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
}
