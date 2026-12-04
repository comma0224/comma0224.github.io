"use client";

import { useState } from "react";
import { copyText, CopyButton } from "@/components/kit/copy-button";
import { Segmented } from "@/components/kit/segmented";
import { SearchInput } from "@/components/search-input";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { localValue, readStrings } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { EMOJIS, SYMBOLS } from "./chars";
import { searchEmoji } from "./names";

type Kind = "symbol" | "emoji";
const KINDS = [{ value: "symbol", label: "특수문자" }, { value: "emoji", label: "이모지" }] as const;
const MAX_RECENT = 30;
const recentStore = localValue<string[]>("special-chars:recent", [], (v) => readStrings(v)?.slice(0, MAX_RECENT));

function CharGrid({ chars, titles, big, onPick }: { chars: readonly string[]; titles?: string[]; big?: boolean; onPick: (c: string) => void }) {
  return (
    <div className={cn("grid gap-tight", big ? "grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))]")}>
      {chars.map((c, i) => (
        <button key={`${c}-${i}`} type="button" title={titles?.[i] ?? c} onClick={() => onPick(c)}
          className={cn("flex aspect-square items-center justify-center rounded-md border transition-colors hover:border-primary-text hover:bg-primary-soft", big ? "text-2xl" : "text-lg")}>
          {c}
        </button>
      ))}
    </div>
  );
}

export function CharsTool() {
  const recent = recentStore.use();
  const [kind, setKind] = useState<Kind>("symbol");
  const [groupKey, setGroupKey] = useState<Record<Kind, string>>({ symbol: SYMBOLS[0].key, emoji: EMOJIS[0].key });
  const [collected, setCollected] = useState("");
  const [query, setQuery] = useState("");

  const groups = kind === "symbol" ? SYMBOLS : EMOJIS;
  const group = groups.find((g) => g.key === groupKey[kind]) ?? groups[0];
  const searching = kind === "emoji" && query.trim() !== "";
  const found = searching ? searchEmoji(query) : [];

  function pick(c: string) {
    void copyText(c);
    setCollected((s) => s + c);
    recentStore.set([c, ...recent.filter((r) => r !== c)].slice(0, MAX_RECENT));
  }

  return (
    <div className="flex flex-col gap-section">
      <Section title="모은 글자" action={<Button size="sm" variant="ghost" disabled={!recent.length} onClick={() => recentStore.set([])}>최근 지우기</Button>}>
        {recent.length > 0 && <CharGrid chars={recent} onPick={pick} />}
        <div className="flex items-center gap-inline">
          <Input aria-label="모은 글자" className="text-base" value={collected} onChange={(e) => setCollected(e.target.value)} />
          <CopyButton text={collected} />
          <Button size="sm" variant="ghost" disabled={!collected} onClick={() => setCollected("")}>비우기</Button>
        </div>
      </Section>
      <Section title={kind === "symbol" ? "특수문자" : "이모지"} action={<Segmented label="종류" value={kind} options={KINDS} onChange={setKind} />}>
        {kind === "emoji" && <SearchInput aria-label="이모지 찾기" placeholder="웃음, 하트, 고양이" value={query} onChange={(e) => setQuery(e.target.value)} className="max-w-80" />}
        {searching ? (
          found.length ? <CharGrid chars={found.map((e) => e.char)} titles={found.map((e) => e.name)} big onPick={pick} /> : <EmptyState found />
        ) : (
          <>
            <div className="flex flex-wrap gap-tight">
              {groups.map((g) => (
                <Button key={g.key} size="sm" variant="outline" aria-pressed={group.key === g.key} onClick={() => setGroupKey({ ...groupKey, [kind]: g.key })}
                  className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">
                  {g.label}
                </Button>
              ))}
            </div>
            <CharGrid chars={group.chars} big={kind === "emoji"} onPick={pick} />
          </>
        )}
      </Section>
    </div>
  );
}
