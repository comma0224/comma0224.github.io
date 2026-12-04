"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatKo } from "@/lib/ko-number";
import { expBetween, type LevelState } from "@/lib/maple/exp";
import { MAX_LEVEL, needOf } from "@/lib/maple/exp-table";
import { cn } from "@/lib/utils";
import { Block } from "./tile";
import { num } from "@/lib/format";

// 레벨별 필요 경험치표 — 기본은 접힘, 200 이상 또는 1레벨부터
export function LevelTable({ start }: { start: LevelState | null }) {
  const [view, setView] = useState<"hidden" | "200" | "all">("hidden");
  const levels = view === "hidden" ? [] : Array.from({ length: view === "all" ? MAX_LEVEL - 1 : 100 }, (_, i) => (view === "all" ? i + 1 : i + 200));
  return (
    <Block
      title="경험치표"
      actions={(
        [
          ["200", "200 이상"],
          ["all", "1레벨부터"],
        ] as const
      ).map(([v, label]) => (
        <Button key={v} size="xs" variant={view === v ? "default" : "outline"} aria-pressed={view === v} onClick={() => setView(view === v ? "hidden" : v)}>
          {label}
        </Button>
      ))}
    >
      {view !== "hidden" && (
        <div className="max-h-120 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>레벨</TableHead>
                <TableHead className="text-right">필요 경험치</TableHead>
                <TableHead className="hidden text-right md:table-cell">누적</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {levels.map((l) => (
                <TableRow key={l} className={cn(start?.level === l && "bg-primary-soft")}>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {l} → {l + 1}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatKo(needOf(l))}
                    <span className="block text-xs text-muted-foreground">{num(needOf(l))}</span>
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground tabular-nums md:table-cell">{formatKo(expBetween(1, l + 1))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Block>
  );
}
