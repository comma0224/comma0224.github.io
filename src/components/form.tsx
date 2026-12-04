"use client";

import type { ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// 폼 공통 부품 — 이름표 붙은 입력칸·체크(디자인 도구 '부품'에 견본). 오류·결과는 알림(toast — useAction 이 띄움)

/** 이름표 + 입력칸 */
export function Field({ label, className, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <label className="flex flex-col gap-tight text-sm">
      <span className="font-medium">{label}</span>
      <Input {...props} className={cn("h-9", className)} />
    </label>
  );
}

/** 체크 칸 */
export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex items-center gap-inline text-sm">
      <Checkbox checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      <span>{children}</span>
    </label>
  );
}
