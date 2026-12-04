import { X } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 목록 줄마다 되풀이되는 삭제·빼기 — ✕ 아이콘(글자만 버튼 28px), 평소 회색·마우스를 올리면 빨강. label 은 마우스를 올리면 뜨는 이름이자 화면 낭독기 이름("삭제", "홍길동 빼기") */
export function RemoveButton({ label, className, ...props }: { label: string } & Omit<ComponentProps<typeof Button>, "children" | "variant" | "size">) {
  return (
    <Button type="button" variant="ghost" size="icon-sm" title={label} aria-label={label} className={cn("text-muted-foreground hover:text-danger", className)} {...props}>
      <X />
    </Button>
  );
}
