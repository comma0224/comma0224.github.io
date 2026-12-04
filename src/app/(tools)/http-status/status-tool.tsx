"use client";

import { useState } from "react";
import { copyText } from "@/components/kit/copy-button";
import { Segmented } from "@/components/kit/segmented";
import { SearchInput } from "@/components/search-input";
import { EmptyState } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { PORTS, type Row, STATUS, STATUS_GROUPS } from "./data";

type Tab = "status" | "port";
const TABS = [{ value: "status", label: "상태 코드" }, { value: "port", label: "포트" }] as const;

function filter(rows: Row[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(([n, name, desc]) => String(n).startsWith(q) || name.toLowerCase().includes(q) || desc.toLowerCase().includes(q));
}

export function StatusTool() {
  const [tab, setTab] = useState<Tab>("status");
  const [query, setQuery] = useState("");
  const rows = filter(tab === "status" ? STATUS : PORTS, query);

  return (
    <div className="flex flex-col gap-group">
      <div className="flex flex-wrap items-center gap-inline">
        <Segmented label="종류" options={TABS} value={tab} onChange={setTab} />
        <SearchInput aria-label="찾기" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={tab === "status" ? "404 · timeout · 권한" : "6379 · mysql · ssh"} className="min-w-0 flex-1 md:max-w-80" />
      </div>
      {rows.length ? (
        <ul className="flex flex-col divide-y rounded-md border">
          {rows.map(([n, name, desc]) => (
            <li key={n} className="flex gap-group px-group py-inline">
              <button
                type="button"
                title="복사"
                className="w-14 shrink-0 cursor-pointer self-start text-left font-mono font-semibold tabular-nums hover:text-primary-text"
                onClick={() => void copyText(String(n))}
              >
                {n}
              </button>
              <div className="flex min-w-0 flex-col gap-tight">
                <div className="flex flex-wrap items-center gap-inline">
                  <span className="font-medium">{name}</span>
                  {tab === "status" && <Badge variant={n >= 400 ? "destructive" : "outline"}>{STATUS_GROUPS[Math.floor(n / 100)]}</Badge>}
                </div>
                <p className="text-sm text-muted-foreground break-keep">{desc}</p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState found />
      )}
    </div>
  );
}
