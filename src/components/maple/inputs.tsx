"use client";

import { useState, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// 입력 칸 — 숫자 칸(쉼표를 붙여 보여 주고 뒤에 단위)·고르기 칸. 레벨업·심볼 계산·최적화가 쓴다

/** 입력 글자 → 숫자(비었거나 숫자가 아니면 null, 쉼표 무시) */
export function toNumber(value: string) {
  const v = value.replace(/,/g, "");
  return v === "" || v === "." || Number.isNaN(Number(v)) ? null : Number(v);
}
const withCommas = (value: string) => value.replace(/^(\d+)/, (n) => n.replace(/\B(?=(\d{3})+(?!\d))/g, ","));

type Props = { unit?: string; decimal?: boolean; className?: string } & Omit<ComponentProps<typeof Input>, "value" | "onChange" | "className">;

/** 글자 그대로 들고 있는 칸(저장값이 글자일 때) */
export function TextNumber({ value, onValue, unit, decimal, className, ...props }: { value: string; onValue: (v: string) => void } & Props) {
  return (
    <span className={cn("flex items-center gap-tight", className)}>
      <Input
        inputMode={decimal ? "decimal" : "numeric"}
        className="h-7 text-right tabular-nums"
        value={withCommas(value)}
        onChange={(e) => {
          // 붙여 넣은 '3,000,000원' 처럼 숫자 밖 글자는 빼고 받음
          const raw = e.target.value.replace(decimal ? /[^\d.]/g : /\D/g, "");
          if ((decimal ? /^\d*\.?\d*$/ : /^\d*$/).test(raw)) onValue(raw);
        }}
        {...props}
      />
      {unit && <span className="shrink-0 text-sm whitespace-nowrap text-muted-foreground">{unit}</span>}
    </span>
  );
}

/**
 * 숫자 상태에 붙는 칸 — 친 글자를 따로 들고 있어 '1.' 처럼 치는 중인 소수점이 지워지지 않게.
 * 밖에서 값이 바뀌면(불러오기·모두 끄기) 그 값을 보여 줌. 0 은 빈칸
 */
export function NumberInput({ value, onNumber, ...props }: { value: number; onNumber: (n: number) => void } & Props) {
  const [text, setText] = useState(value ? String(value) : "");
  const shown = (toNumber(text) ?? 0) === value ? text : value ? String(value) : "";
  return (
    <TextNumber
      value={shown}
      onValue={(v) => {
        setText(v);
        onNumber(toNumber(v) ?? 0);
      }}
      {...props}
    />
  );
}

/** 고르기 칸 — [값, 이름] 목록(값은 숫자·글자) */
export function Choice<T extends string | number>({ value, options, onChange, label, className, disabled }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string; className?: string; disabled?: boolean }) {
  const items = options.map(([v, l]) => ({ value: String(v), label: l }));
  return (
    <Select
      value={String(value)}
      items={items}
      disabled={disabled}
      onValueChange={(v) => {
        const hit = options.find(([o]) => String(o) === v);
        if (hit) onChange(hit[0]);
      }}
    >
      <SelectTrigger size="sm" aria-label={label} className={cn("w-full", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((it) => (
          <SelectItem key={it.value} value={it.value}>
            {it.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
