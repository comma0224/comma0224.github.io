import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 테두리 칸 — 제목 + 오른쪽 버튼 */
export function Block({ title, actions, children, className }: { title: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("@container flex min-w-0 flex-col gap-group rounded-md border p-group", className)}>
      <div className="flex flex-wrap items-center gap-inline">
        <h3 className="font-medium">{title}</h3>
        {actions && <div className="ml-auto flex items-center gap-inline">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
