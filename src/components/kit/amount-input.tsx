"use client";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** 칸 글자('1,234.5') → 숫자. 비었거나 숫자가 아니면 null */
export function toAmount(value: string) {
  const v = value.replace(/,/g, "");
  return v === "" || v === "-" || v === "." || Number.isNaN(Number(v)) ? null : Number(v);
}

// 정수 부분에 쉼표
const withCommas = (value: string) => value.replace(/^(-?\d+)/, (n) => n.replace(/\B(?=(\d{3})+(?!\d))/g, ","));

/** 금액·숫자 칸 — 쉼표를 붙여 보여 주고 onValue 엔 쉼표 없는 글자. 뒤에 단위(원·%·개월). 붙여 넣은 '3,000,000원' 의 숫자 밖 글자는 뺀다 */
export function AmountInput({ value, onValue, unit, decimal, negative, className, ...props }: {
  value: string;
  onValue: (value: string) => void;
  unit?: string;
  decimal?: boolean;
  negative?: boolean;
} & Omit<React.ComponentProps<typeof Input>, "value" | "onChange">) {
  const keep = negative ? (decimal ? /[^\d.-]/g : /[^\d-]/g) : decimal ? /[^\d.]/g : /\D/g;
  const ok = negative ? (decimal ? /^-?\d*\.?\d*$/ : /^-?\d*$/) : decimal ? /^\d*\.?\d*$/ : /^\d*$/;
  return (
    <span className="flex items-center gap-tight">
      <Input
        inputMode={decimal ? "decimal" : "numeric"}
        className={cn("h-8 text-right font-mono", className)}
        value={withCommas(value)}
        onChange={(e) => {
          const raw = e.target.value.replace(keep, "");
          if (ok.test(raw)) onValue(raw);
        }}
        {...props}
      />
      {unit && <span className="shrink-0 text-sm whitespace-nowrap text-muted-foreground">{unit}</span>}
    </span>
  );
}
