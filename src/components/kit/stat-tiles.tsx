import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 점수·기록 칸 하나 — 이름 + 큰 값 + 보조 글자 */
export function StatTile({ label, children, sub, className }: { label: string; children: ReactNode; sub?: string; className?: string }) {
  return (
    <div className={cn("flex min-w-24 flex-1 flex-col items-center gap-tight rounded-md border py-inline", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      {typeof children === "object" ? children : <span className="font-mono text-lg font-semibold tabular-nums">{children}</span>}
      {sub && <span className="text-xs text-muted-foreground tabular-nums">{sub}</span>}
    </div>
  );
}

/** 점수판 — 게임·측정 도구 위쪽의 점수·기록 줄(좁으면 줄바꿈) */
export function StatTiles({ items, className }: { items: readonly (readonly [string, ReactNode, string?])[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-inline", className)}>
      {items.map(([label, value, sub]) => <StatTile key={label} label={label} sub={sub}>{value}</StatTile>)}
    </div>
  );
}
