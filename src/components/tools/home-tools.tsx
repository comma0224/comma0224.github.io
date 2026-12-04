"use client";

import { useState, type ReactNode } from "react";
import { EmptyState } from "@/components/status";
import { SearchInput } from "@/components/search-input";
import { AppTileGrid } from "@/components/tools/app-tile";

type Item = { key: string; text: string; node: ReactNode };

/** 칸은 서버(빌드)가 그리고 — 아이콘 목록이 방문자에게 가지 않게 — 여기선 찾는 말로 거르기만 */
export function HomeTools({ groups }: { groups: { group: string; items: Item[] }[] }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = groups.map((g) => ({ ...g, items: q ? g.items.filter((i) => i.text.includes(q)) : g.items })).filter((g) => g.items.length > 0);
  return (
    <div className="flex flex-col gap-section">
      <SearchInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="도구 찾기" aria-label="도구 찾기" className="md:max-w-sm" />
      {shown.length === 0 ? (
        <EmptyState found />
      ) : (
        shown.map((g) => (
          <section key={g.group} className="flex flex-col gap-group">
            <h2 className="text-sm font-semibold text-muted-foreground">{g.group}</h2>
            <AppTileGrid>
              {g.items.map((i) => (
                <div key={i.key}>{i.node}</div>
              ))}
            </AppTileGrid>
          </section>
        ))
      )}
    </div>
  );
}
