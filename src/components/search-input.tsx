import { Search } from "lucide-react";
import type { ComponentProps } from "react";
import { ComboInput } from "@/components/combo-input";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const icon = <Search aria-hidden className="pointer-events-none absolute top-1/2 right-inline size-4 -translate-y-1/2 text-muted-foreground" />;

/**
 * 찾기 칸 — 입력칸 오른쪽 안에 돋보기. aria-label 은 꼭(무엇을 찾는지: "메모 찾기").
 * 폭·높이는 className(바깥 상자에 붙는다), 입력칸 자체에 더할 건 inputClassName
 */
export function SearchInput({ className, inputClassName, ...props }: Omit<ComponentProps<typeof Input>, "type"> & { "aria-label": string; inputClassName?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Input type="search" {...props} className={cn("pr-8", inputClassName)} />
      {icon}
    </div>
  );
}

/** 후보가 뜨는 찾기 칸(ComboInput) — 쓰는 법은 SearchInput 과 같고 value·onChange 만 글자로 */
export function SearchCombo({ className, inputClassName, ...props }: Omit<ComponentProps<typeof ComboInput>, "type"> & { "aria-label": string; inputClassName?: string }) {
  return (
    <div className={cn("relative", className)}>
      <ComboInput type="search" {...props} className={cn("pr-8", inputClassName)} />
      {icon}
    </div>
  );
}
