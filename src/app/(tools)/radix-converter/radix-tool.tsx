"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/format";
import { group, parse } from "./radix";

const FIXED = [2, 8, 10, 16];

export function RadixTool() {
  const [source, setSource] = useState({ base: 10, text: "255" });
  const [custom, setCustom] = useState(36);
  const [grouped, setGrouped] = useState(false);
  const [upper, setUpper] = useState(true);

  let value: bigint | null = null;
  let error = "";
  try {
    value = parse(source.text, source.base);
  } catch (e) {
    if (source.text.trim()) error = (e as Error).message;
  }

  const show = (base: number) => {
    if (source.base === base) return source.text;
    if (value === null) return "";
    let s = value.toString(base);
    if (upper) s = s.toUpperCase();
    if (grouped && (base === 2 || base === 16)) s = s.startsWith("-") ? `-${group(s.slice(1), 4)}` : group(s, 4);
    return s;
  };
  const bits = value === null ? 0 : (value < 0n ? -value : value).toString(2).length;

  return (
    <Section title="변환" action={<Button size="sm" variant="ghost" disabled={!source.text} onClick={() => setSource({ ...source, text: "" })}>지우기</Button>}>
      <div className="flex flex-col gap-inline">
        {[...FIXED, custom].map((base, i) => (
          <div key={i} className="flex items-center gap-inline">
            {i < FIXED.length ? (
              <span className="w-24 shrink-0 text-sm text-muted-foreground">{base}진수</span>
            ) : (
              <span className="flex w-24 shrink-0 items-center gap-tight text-sm text-muted-foreground">
                <IntInput aria-label="진수" min={2} max={36} className="w-14" value={custom} onChange={(b) => {
                  if (source.base === custom && !FIXED.includes(custom)) setSource({ base: b, text: show(b) });
                  setCustom(b);
                }} />
                진수
              </span>
            )}
            <Input aria-label={`${base}진수`} spellCheck={false} className="h-8 min-w-0 flex-1 font-mono" value={show(base)} onChange={(e) => setSource({ base, text: e.target.value })} />
            <CopyButton text={value === null ? "" : show(base)} />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-group gap-y-inline">
        <Check checked={grouped} onChange={setGrouped}>4자리씩 띄우기</Check>
        <Check checked={upper} onChange={setUpper}>대문자</Check>
        {value !== null && <span className="ml-auto text-xs text-muted-foreground tabular-nums">{num(bits)}비트 · {num(Math.ceil(bits / 8))}바이트</span>}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </Section>
  );
}
