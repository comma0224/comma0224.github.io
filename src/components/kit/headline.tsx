import type { ReactNode } from "react";

/** 계산 결과의 가장 큰 값 — 이름 · 큰 숫자 · 보조 한 줄 */
export function Headline({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex flex-col gap-tight rounded-md bg-primary-soft p-group">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-mono text-2xl font-semibold break-all text-primary-text tabular-nums">{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}
