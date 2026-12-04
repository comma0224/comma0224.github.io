import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** 검사 결과 머리 — 이름표 · 큰 제목 · 한 줄 · 풀이 · 특징 배지 */
export function TestResult({ label, title, sub, desc, traits, children, onRestart }: {
  label: string; title: ReactNode; sub?: ReactNode; desc?: ReactNode; traits?: readonly string[]; children?: ReactNode; onRestart: () => void;
}) {
  return (
    <div className="flex flex-col gap-group">
      <div className="flex flex-col gap-tight rounded-md bg-primary-soft p-group">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-2xl font-semibold text-primary-text">{title}</span>
        {sub && <span className="text-sm text-muted-foreground">{sub}</span>}
      </div>
      {desc && <p className="text-sm leading-relaxed">{desc}</p>}
      {traits && traits.length > 0 && (
        <div className="flex flex-wrap gap-tight">
          {traits.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
        </div>
      )}
      {children}
      <Button variant="outline" className="self-start" onClick={onRestart}>
        <RotateCcw />
        다시 하기
      </Button>
    </div>
  );
}

/** 0~100 막대 목록 — strong 줄은 메인 색 */
export function ScoreBars({ items }: { items: readonly { label: string; value: number; strong?: boolean; note?: string }[] }) {
  return (
    <div className="flex flex-col gap-inline text-sm">
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-inline">
          <span className={cn("truncate", it.strong ? "font-medium text-primary-text" : "text-muted-foreground")}>{it.label}</span>
          <div className="h-2 overflow-hidden rounded-[1px] bg-border">
            <div className={cn("h-full", it.strong ? "bg-primary" : "bg-muted-foreground/50")} style={{ width: `${Math.min(Math.max(it.value, 0), 100)}%` }} />
          </div>
          <span className="text-right font-mono text-xs tabular-nums">{it.note ?? `${it.value}%`}</span>
        </div>
      ))}
    </div>
  );
}

/** 결과 아래 짧은 조언 한 칸 */
export function TipBox({ children }: { children: ReactNode }) {
  return <p className="rounded-md border p-group text-sm leading-relaxed">{children}</p>;
}
