import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** 글자 표(주요 시기·예정일 목록) — 줄마다 칸 글자, tone 으로 줄을 강조(primary)·흐리게(muted) */
export function SimpleTable({ head, rows, tone }: { head: readonly string[]; rows: readonly (readonly ReactNode[])[]; tone?: (i: number) => "primary" | "muted" | undefined }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">{head.map((h) => <th key={h} className="px-inline py-tight font-normal whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className={cn("border-b last:border-0", tone?.(i) === "primary" && "bg-primary-soft font-semibold text-primary-text", tone?.(i) === "muted" && "text-muted-foreground")}>
              {row.map((cell, j) => <td key={j} className="px-inline py-tight break-keep">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
