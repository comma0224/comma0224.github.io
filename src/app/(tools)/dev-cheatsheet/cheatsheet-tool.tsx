"use client";

import { useState } from "react";
import { copyText } from "@/components/kit/copy-button";
import { Pick } from "@/components/kit/pick";
import { SearchInput } from "@/components/search-input";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { cn } from "@/lib/utils";
import { SHEETS } from "./sheets";

const OPTIONS = SHEETS.map((s) => ({ value: s.id, label: s.name }));

export function CheatsheetTool() {
  const [id, setId] = useState(SHEETS[0].id);
  const [query, setQuery] = useState("");
  const sheet = SHEETS.find((s) => s.id === id) ?? SHEETS[0];
  const q = query.trim().toLowerCase();
  const rows = q ? sheet.rows.filter(([a, b]) => a.toLowerCase().includes(q) || b.toLowerCase().includes(q)) : sheet.rows;
  return (
    <Section title={sheet.name} action={<Pick aria-label="참조표" value={id} options={OPTIONS} onChange={(v) => { setId(v); setQuery(""); }} className="w-44" />}>
      <SearchInput aria-label="찾기" value={query} onChange={(e) => setQuery(e.target.value)} />
      {rows.length === 0 ? <EmptyState found /> : (
        <div className="max-h-[640px] overflow-auto rounded-md border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-background text-xs text-muted-foreground"><tr className="border-b">{sheet.columns.map((c) => <th key={c} className="px-inline py-tight text-left font-medium">{c}</th>)}</tr></thead>
            <tbody className="divide-y">
              {rows.map(([a, b]) => (
                <tr key={a} className="cursor-pointer hover:bg-muted" onClick={() => copyText(a)} title="눌러서 복사">
                  <td className={cn("px-inline py-tight align-top", sheet.mono && "font-mono break-all")}>{a}</td>
                  <td className="px-inline py-tight">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
