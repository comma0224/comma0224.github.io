"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 몇 가지 중 하나 고르기(인코딩·디코딩 같은 방식) — 테두리 버튼 묶음, 고른 것은 옅은 메인 색 바탕 */
export function Segmented<V extends string>({ options, value, onChange, className, label }: { options: readonly { value: V; label: string }[]; value: V; onChange: (v: V) => void; className?: string; label?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex flex-wrap gap-tight", className)}>
      {options.map((o) => (
        <Button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          size="sm"
          variant="outline"
          className="min-w-14 aria-checked:border-primary-text aria-checked:bg-primary-soft aria-checked:text-primary-text"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </Button>
      ))}
    </div>
  );
}
