"use client";

import { useState } from "react";
import { Section } from "@/components/section";
import { cn } from "@/lib/utils";

// 한국 mm 기준 — US 남성은 260mm 가 8 이고 5mm 마다 0.5, 여성 = 남성 + 1.5, UK = 남성 - 0.5, EU ≈ (cm + 1.5) × 1.5. 브랜드마다 0.5 정도 다를 수 있다
const COLUMNS = [["mm", "한국 (mm)"], ["usMen", "US 남성"], ["usWomen", "US 여성"], ["uk", "UK"], ["eu", "EU"]] as const;
type Key = (typeof COLUMNS)[number][0];
const SIZES = Array.from({ length: 21 }, (_, i) => {
  const mm = 210 + i * 5;
  const usMen = 8 + (mm - 260) / 10;
  return { mm, usMen, usWomen: usMen + 1.5, uk: usMen - 0.5, eu: Math.round((mm / 10 + 1.5) * 1.5 * 2) / 2 };
});
const show = (key: Key, n: number) => (key === "mm" ? String(n) : n.toFixed(1).replace(/\.0$/, ""));

export function ShoeTool() {
  const [index, setIndex] = useState(10);
  return (
    <Section title="사이즈표">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              {COLUMNS.map(([k, label]) => <th key={k} className="px-inline py-tight font-normal whitespace-nowrap">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {SIZES.map((s, i) => (
              <tr
                key={s.mm}
                aria-selected={i === index}
                className={cn("cursor-pointer border-b last:border-0 hover:bg-muted", i === index && "bg-primary-soft font-semibold text-primary-text hover:bg-primary-soft")}
                onClick={() => setIndex(i)}
              >
                {COLUMNS.map(([k]) => <td key={k} className="px-inline py-tight text-center font-mono tabular-nums">{show(k, s[k])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
