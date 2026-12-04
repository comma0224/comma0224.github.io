"use client";

import { ArrowLeftRight } from "lucide-react";
import { Fragment, useDeferredValue, useMemo, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Check } from "@/components/form";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { num } from "@/lib/format";
import { cn } from "@/lib/utils";
import { diffLines, type Row } from "./diff";

const CONTEXT = 3; // 바뀐 줄 앞뒤로 보일 같은 줄 수
type Line = Row | { type: "skip"; count: number };

function collapse(rows: Row[]): Line[] {
  const keep = rows.map(() => false);
  rows.forEach((r, i) => {
    if (r.type === "equal") return;
    for (let j = Math.max(0, i - CONTEXT); j <= Math.min(rows.length - 1, i + CONTEXT); j++) keep[j] = true;
  });
  const lines: Line[] = [];
  rows.forEach((r, i) => {
    if (keep[i]) return void lines.push(r);
    const last = lines[lines.length - 1];
    if (last?.type === "skip") last.count++;
    else lines.push({ type: "skip", count: 1 });
  });
  return lines;
}

const ROW = { equal: "", delete: "bg-danger-soft", insert: "bg-primary-soft" };
const MARK = { equal: "", delete: "bg-danger-border", insert: "bg-primary/25" };
const SIGN = { equal: " ", delete: "−", insert: "+" };

export function DiffTool() {
  const [before, setBefore] = useState("");
  const [after, setAfter] = useState("");
  const [onlyChanges, setOnlyChanges] = useState(true);
  // 긴 글도 입력이 끊기지 않게 비교는 한 박자 늦게
  const a = useDeferredValue(before);
  const b = useDeferredValue(after);
  const result = useMemo(() => (a || b ? diffLines(a, b) : null), [a, b]);
  const lines: Line[] = result ? (onlyChanges ? collapse(result.rows) : result.rows) : [];
  const same = result && result.added === 0 && result.removed === 0;

  return (
    <div className="flex flex-col gap-section">
      <Columns>
        <Section title="원래 글"><Textarea aria-label="원래 글" rows={10} spellCheck={false} className="font-mono" value={before} onChange={(e) => setBefore(e.target.value)} /></Section>
        <Section title="바뀐 글"><Textarea aria-label="바뀐 글" rows={10} spellCheck={false} className="font-mono" value={after} onChange={(e) => setAfter(e.target.value)} /></Section>
      </Columns>
      <Section
        title="결과"
        action={
          <div className="flex items-center gap-tight">
            {result && !same && <><Badge variant="outline">+{num(result.added)}</Badge><Badge variant="destructive">−{num(result.removed)}</Badge></>}
            <Button size="sm" variant="ghost" disabled={!before && !after} onClick={() => { setBefore(after); setAfter(before); }}><ArrowLeftRight />서로 바꾸기</Button>
          </div>
        }
      >
        <Check checked={onlyChanges} onChange={setOnlyChanges}>바뀐 부분만</Check>
        {result?.approx && <p className="text-sm text-warning">차이가 너무 많아 일부는 줄 단위로만 비교했어요..</p>}
        {!result ? null : same ? <EmptyState title="두 글이 같아요" /> : (
          <div className="max-h-[600px] overflow-auto rounded-md border">
            <table className="w-full font-mono text-xs">
              <tbody>
                {lines.map((line, i) =>
                  line.type === "skip" ? (
                    <tr key={i} className="border-y text-muted-foreground"><td colSpan={4} className="px-group py-tight text-center font-sans">같은 줄 {num(line.count)}개</td></tr>
                  ) : (
                    <tr key={i} className={ROW[line.type]}>
                      <td className="w-px px-inline text-right whitespace-nowrap text-muted-foreground select-none">{line.a ?? ""}</td>
                      <td className="w-px px-inline text-right whitespace-nowrap text-muted-foreground select-none">{line.b ?? ""}</td>
                      <td className={cn("w-px px-tight select-none", line.type === "delete" ? "text-danger" : "text-primary-text")} aria-label={line.type === "equal" ? undefined : line.type === "delete" ? "빠짐" : "더해짐"}>{SIGN[line.type]}</td>
                      <td className="px-inline break-all whitespace-pre-wrap">
                        {line.parts.map((p, j) => <Fragment key={j}>{p.changed ? <mark className={cn("text-foreground", MARK[line.type])}>{p.text}</mark> : p.text}</Fragment>)}
                        {line.parts.every((p) => !p.text) && " "}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}
