"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Section } from "@/components/section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { num } from "@/lib/format";
import { diff, show, type Kind } from "./diff";

const LABEL: Record<Kind, string> = { added: "추가", removed: "삭제", changed: "변경" };
const MAX_ROWS = 500;

function read(text: string, name: string): { value: unknown } | { error: string } | null {
  if (!text.trim()) return null;
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { error: `${name} JSON 형식이 맞지 않아요..` };
  }
}

export function DiffTool() {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const a = read(left, "원본");
  const b = read(right, "비교본");
  const errors = [a, b].flatMap((x) => (x && "error" in x ? [x.error] : []));
  const diffs = a && b && "value" in a && "value" in b ? diff(a.value, b.value) : null;
  const report = diffs?.map((d) => `${LABEL[d.kind]}\t${d.path}\t${show(d.before)}\t${show(d.after)}`).join("\n") ?? "";

  const editor = (label: string, value: string, set: (v: string) => void) => (
    <Section title={label} action={<Button size="sm" variant="ghost" disabled={!value} onClick={() => set("")}>지우기</Button>}>
      <Textarea aria-label={label} rows={12} spellCheck={false} className="font-mono" value={value} onChange={(e) => set(e.target.value)} />
    </Section>
  );

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        {editor("원본", left, setLeft)}
        {editor("비교본", right, setRight)}
      </Columns>
      {(errors.length > 0 || diffs) && (
        <Section title="차이" action={diffs && diffs.length > 0 && <CopyButton text={report} />}>
          {errors.map((e) => (
            <p key={e} className="text-sm text-danger">{e}</p>
          ))}
          {diffs && diffs.length === 0 && <p className="text-sm">두 JSON 의 값이 같아요</p>}
          {diffs && diffs.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground">{(["added", "removed", "changed"] as Kind[]).map((k) => `${LABEL[k]} ${num(diffs.filter((d) => d.kind === k).length)}`).join(" · ")}</p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">종류</TableHead>
                    <TableHead>경로</TableHead>
                    <TableHead>원본</TableHead>
                    <TableHead>비교본</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {diffs.slice(0, MAX_ROWS).map((d) => (
                    <TableRow key={d.path} className="align-top">
                      <TableCell>
                        <Badge variant={d.kind === "changed" ? "default" : "outline"} className={d.kind === "removed" ? "text-danger" : undefined}>{LABEL[d.kind]}</Badge>
                      </TableCell>
                      <TableCell className="font-mono break-all whitespace-normal">{d.path}</TableCell>
                      <TableCell className="max-w-60 font-mono break-all whitespace-normal">{show(d.before)}</TableCell>
                      <TableCell className="max-w-60 font-mono break-all whitespace-normal">{show(d.after)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {diffs.length > MAX_ROWS && <p className="text-xs text-muted-foreground">앞 {num(MAX_ROWS)}줄만 보여요 — 전체는 복사로</p>}
            </>
          )}
        </Section>
      )}
    </div>
  );
}
