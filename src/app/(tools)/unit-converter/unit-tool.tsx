"use client";

import { useState } from "react";
import { copyText } from "@/components/kit/copy-button";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CATEGORIES, convert, formatValue } from "./units";

const KINDS = CATEGORIES.map((c) => ({ value: c.key, label: c.label }));

export function UnitTool() {
  const [kind, setKind] = useState(CATEGORIES[0].key);
  const [value, setValue] = useState("1");
  const [picked, setPicked] = useState<Record<string, string>>({});

  const category = CATEGORIES.find((c) => c.key === kind)!;
  const from = category.units.find((u) => u.key === (picked[kind] ?? category.defaultUnit))!;
  const n = value.trim() === "" ? null : Number(value);
  const valid = n !== null && Number.isFinite(n);

  return (
    <Section title="변환">
      <Segmented label="종류" options={KINDS} value={kind} onChange={setKind} />
      <div className="flex flex-wrap items-center gap-inline">
        <Input inputMode="decimal" aria-label="값" className="h-8 max-w-40 text-right font-mono" value={value} onChange={(e) => setValue(e.target.value.replace(/[,\s]/g, ""))} />
        <Pick aria-label="단위" className="w-48" options={category.units.map((u) => ({ value: u.key, label: u.label }))} value={from.key} onChange={(v) => setPicked({ ...picked, [kind]: v })} />
      </div>
      {value.trim() !== "" && !valid && <p className="text-sm text-danger">숫자가 아니에요..</p>}
      <ul className="flex flex-col divide-y rounded-md border text-sm">
        {category.units.map((u) => {
          const result = valid ? formatValue(convert(n, from, u)) : "";
          return (
            <li key={u.key} className={cn("flex items-center justify-between gap-inline px-group py-tight", u.key === from.key && "bg-primary-soft")}>
              <span>{u.label}</span>
              <button type="button" title="복사" disabled={!result} className="cursor-pointer font-mono tabular-nums hover:text-primary-text disabled:cursor-default" onClick={() => copyText(result.replace(/,/g, ""))}>
                {result || "—"}
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
