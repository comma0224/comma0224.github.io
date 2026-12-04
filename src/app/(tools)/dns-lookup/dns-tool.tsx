"use client";

import { useState } from "react";
import { CopyButton } from "@/components/kit/copy-button";
import { Section } from "@/components/section";
import { EmptyState, Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAction } from "@/lib/async";
import { hostOf, lookupAll, TYPE_NAMES, TYPES, ttlText, type Answer } from "./dns";

export function DnsTool() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<{ domain: string; rows: Answer[] | null } | null>(null);
  const action = useAction();

  const lookup = () => {
    const domain = hostOf(input);
    if (!domain.includes(".")) return toast("도메인을 확인해 주세요.. comma.rest 처럼 적어 주세요", "warning");
    void action.run(async () => setResult({ domain, rows: await lookupAll(domain) }));
  };

  const rows = result?.rows ?? [];
  const missingTypes = result?.rows ? TYPES.filter((t) => !rows.some((a) => TYPE_NAMES[a.type] === t)) : [];
  const text = rows.map((a) => `${a.name.replace(/\.$/, "")}\t${a.TTL}\t${TYPE_NAMES[a.type] ?? a.type}\t${a.data}`).join("\n");

  return (
    <div className="flex flex-col gap-group">
      <form className="flex flex-wrap items-center gap-inline" onSubmit={(e) => { e.preventDefault(); lookup(); }}>
        <Input aria-label="도메인" className="h-9 min-w-0 flex-1 font-mono md:max-w-md" spellCheck={false} placeholder="comma.rest" value={input} onChange={(e) => setInput(e.target.value)} />
        <Button type="submit" disabled={action.busy}>조회</Button>
        {action.busy && <Spinner size="sm" />}
      </form>
      {result && (
        <Section title={result.domain} action={rows.length > 0 && <CopyButton text={text} />}>
          {result.rows === null ? (
            <EmptyState title="없는 도메인이에요.. (NXDOMAIN)" />
          ) : rows.length === 0 ? (
            <EmptyState found />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>타입</TableHead>
                    <TableHead>이름</TableHead>
                    <TableHead>값</TableHead>
                    <TableHead className="text-right">TTL</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((a, i) => (
                    <TableRow key={i} className="align-top">
                      <TableCell className="font-mono text-xs font-semibold">{TYPE_NAMES[a.type] ?? a.type}</TableCell>
                      <TableCell className="font-mono text-xs break-all whitespace-normal">{a.name.replace(/\.$/, "")}</TableCell>
                      <TableCell className="font-mono text-xs break-all whitespace-normal">{a.data}</TableCell>
                      <TableCell className="text-right text-xs whitespace-nowrap text-muted-foreground">{ttlText(a.TTL)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {missingTypes.length > 0 && <p className="text-xs text-muted-foreground">없는 레코드: {missingTypes.join(", ")}</p>}
            </>
          )}
        </Section>
      )}
    </div>
  );
}
