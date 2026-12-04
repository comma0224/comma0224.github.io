"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pad2 } from "@/lib/format";
import { useNow } from "@/lib/local-value";
import { CronBuilder } from "./cron-builder";
import { describeCron, nextRuns, parseCron, WEEKDAY_KO, type Cron } from "./cron";

const EXAMPLES = [
  { label: "5분마다", value: "*/5 * * * *" },
  { label: "평일 9시", value: "0 9 * * 1-5" },
  { label: "매월 1일", value: "0 0 1 * *" },
  { label: "10초마다(Spring)", value: "*/10 * * * * *" },
];
const NAMES_5 = ["분", "시", "일", "월", "요일"];
const NAMES_6 = ["초", ...NAMES_5];

function parse(expr: string): { cron: Cron } | { error: string } | null {
  if (!expr.trim()) return null;
  try {
    return { cron: parseCron(expr) };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

function runText(t: number, seconds: boolean) {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} (${WEEKDAY_KO[d.getDay()]}) ${pad2(d.getHours())}:${pad2(d.getMinutes())}${seconds ? `:${pad2(d.getSeconds())}` : ""}`;
}

function until(ms: number) {
  const m = Math.floor(ms / 60_000);
  if (m < 1) return `${Math.max(1, Math.round(ms / 1000))}초 뒤`;
  if (m < 60) return `${m}분 뒤`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}시간 ${m % 60}분 뒤`;
  return `${Math.floor(h / 24)}일 ${h % 24}시간 뒤`;
}

export function CronTool() {
  const now = useNow(30_000);
  const [expr, setExpr] = useState("0 9 * * 1-5");
  const parsed = parse(expr);
  const cron = parsed && "cron" in parsed ? parsed.cron : null;
  const runs = cron && now !== null ? nextRuns(cron, now) : [];
  const tokens = expr.trim().split(/\s+/);
  const names = cron?.hasSeconds ? NAMES_6 : NAMES_5;

  return (
    <Columns>
      <Section title="Cron 식">
        <Input aria-label="Cron 식" spellCheck={false} className="h-9 font-mono" value={expr} onChange={(e) => setExpr(e.target.value)} />
        <div className="flex flex-wrap gap-tight">
          {EXAMPLES.map((e) => (
            <Button key={e.value} size="sm" variant="outline" onClick={() => setExpr(e.value)}>{e.label}</Button>
          ))}
        </div>
        <CronBuilder onBuild={setExpr} />
        {parsed && "error" in parsed && <p className="text-sm text-danger">{parsed.error}</p>}
        {cron && !expr.trim().startsWith("@") && (
          <Table>
            <TableHeader>
              <TableRow>
                {names.map((n) => <TableHead key={n} className="text-center">{n}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                {names.map((n, i) => <TableCell key={n} className="text-center font-mono break-all whitespace-normal">{tokens[i]}</TableCell>)}
              </TableRow>
            </TableBody>
          </Table>
        )}
      </Section>
      <Section title="뜻" action={cron && <Badge variant="outline">{cron.hasSeconds ? "Spring 6칸" : "crontab 5칸"}</Badge>}>
        {cron && (
          <>
            <p className="text-lg font-semibold">{describeCron(cron)}</p>
            <h3 className="text-sm font-medium">다음 실행</h3>
            {runs.length ? (
              <ol className="flex flex-col divide-y rounded-md border text-sm">
                {runs.map((t, i) => (
                  <li key={t} className="flex items-center gap-inline px-inline py-tight">
                    <span className="w-5 text-muted-foreground tabular-nums">{i + 1}</span>
                    <span className="flex-1 font-mono tabular-nums">{runText(t, cron.hasSeconds)}</span>
                    <span className="text-xs text-muted-foreground">{now !== null && until(t - now)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              now !== null && <p className="text-sm text-muted-foreground">앞으로 8년 안에 도는 날이 없어요..</p>
            )}
          </>
        )}
      </Section>
    </Columns>
  );
}
