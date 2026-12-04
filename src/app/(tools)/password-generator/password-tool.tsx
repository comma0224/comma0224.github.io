"use client";

import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { entropyBits, generate, SETS, strength, type Options } from "./password";

const MIN = 4;
const MAX = 64;
const COUNT = 5;
const TONE = { danger: "text-danger", warning: "text-warning", ok: "text-primary-text" };

export function PasswordTool() {
  const [o, setO] = useState<Options>({ length: 16, sets: { upper: true, lower: true, digit: true, symbol: true }, noAmbiguous: false });
  const [list, setList] = useState<string[]>([]);
  const [round, setRound] = useState(0);

  // 고른 값이 바뀌거나 '다시'를 누르면 새로 — 난수는 브라우저에서만
  useEffect(() => {
    const id = setTimeout(() => setList(generate(o, COUNT)));
    return () => clearTimeout(id);
  }, [o, round]);

  const bits = entropyBits(o);
  const level = strength(bits);
  const set = (patch: Partial<Options>) => setO((p) => ({ ...p, ...patch }));

  return (
    <Columns>
      <Section title="조건">
        <div className="flex items-center gap-group text-sm">
          <span>길이</span>
          <Range size="sm" min={MIN} max={MAX} value={o.length} aria-label="길이" className="flex-1" onChange={(e) => set({ length: Number(e.target.value) })} />
          <IntInput aria-label="길이" value={o.length} onChange={(length) => set({ length })} min={MIN} max={MAX} className="w-16" />
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-inline">
          {SETS.map((s) => (
            <Check key={s.key} checked={o.sets[s.key]} onChange={(v) => set({ sets: { ...o.sets, [s.key]: v } })}>
              {s.label}
            </Check>
          ))}
          <Check checked={o.noAmbiguous} onChange={(noAmbiguous) => set({ noAmbiguous })}>
            헷갈리는 글자 빼기 0O1lI
          </Check>
        </div>
      </Section>
      <Section
        title="비밀번호"
        action={bits > 0 && <span className={cn("text-sm font-medium", TONE[level.tone])}>{level.label} · {bits}비트</span>}
      >
        {list.length ? (
          <ul className="flex flex-col gap-inline">
            {list.map((p, i) => (
              <li key={i} className="flex items-center gap-inline rounded-md border p-inline">
                <span className="min-w-0 flex-1 font-mono text-sm break-all">{p}</span>
                <CopyButton text={p} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={bits ? undefined : "글자 종류를 하나 이상 골라 주세요"} />
        )}
        <div>
          <Button size="sm" disabled={!bits} onClick={() => setRound((r) => r + 1)}>
            <RefreshCw aria-hidden />
            다시
          </Button>
        </div>
      </Section>
    </Columns>
  );
}
