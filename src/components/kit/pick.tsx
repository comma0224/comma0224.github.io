"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** 고르기 상자(펼쳐 고름) — 고를 것이 넷을 넘거나 자리가 좁을 때. 둘~넷이면 Segmented */
export function Pick<V extends string>({ options, value, onChange, className, disabled, "aria-label": label }: { options: readonly { value: V; label: string }[]; value: V; onChange: (v: V) => void; className?: string; disabled?: boolean; "aria-label"?: string }) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v as V)} items={options as { value: V; label: string }[]} disabled={disabled}>
      <SelectTrigger aria-label={label} className={cn("h-8", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
