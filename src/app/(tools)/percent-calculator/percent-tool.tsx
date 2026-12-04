"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { copyText } from "@/components/kit/copy-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";

interface Formula {
  /** 칸 사이 글자: [가운데, 뒤] */
  words: [string, string];
  calc: (a: number, b: number) => number | null;
  unit: string;
  /** 바뀐 비율은 늘었나 줄었나를 붙인다 */
  describe?: (v: number) => string;
}

const FORMULAS: Formula[] = [
  { words: ["의", "% 는"], calc: (a, b) => (a * b) / 100, unit: "" },
  { words: ["는(은)", "의"], calc: (a, b) => (b === 0 ? null : (a / b) * 100), unit: "%" },
  { words: ["에서", "(으)로 바뀌면"], calc: (a, b) => (a === 0 ? null : ((b - a) / Math.abs(a)) * 100), unit: "%", describe: (v) => (v > 0 ? "증가" : v < 0 ? "감소" : "그대로") },
  { words: ["에서", "% 늘리면"], calc: (a, b) => a * (1 + b / 100), unit: "" },
  { words: ["에서", "% 줄이면"], calc: (a, b) => a * (1 - b / 100), unit: "" },
];

// 소수점 계산 오차(0.1+0.2)를 감추고 쉼표 — 소수 열째 자리까지
const NUM = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 10 });
const EMPTY = () => FORMULAS.map(() => ["", ""] as [string, string]);

export function PercentTool() {
  const [values, setValues] = useState(EMPTY);
  const update = (row: number, i: 0 | 1, v: string) => setValues((prev) => prev.map((p, r) => (r === row ? (i ? [p[0], v] : [v, p[1]]) : p)));

  return (
    <Section title="계산" action={<Button size="sm" variant="ghost" onClick={() => setValues(EMPTY())}>모두 지우기</Button>}>
      <ul className="flex flex-col divide-y rounded-md border">
        {FORMULAS.map((f, row) => {
          const [a, b] = values[row];
          const na = toAmount(a);
          const nb = toAmount(b);
          const value = na === null || nb === null ? null : f.calc(na, nb);
          const ok = value !== null && Number.isFinite(value);
          const text = ok ? NUM.format(f.describe ? Math.abs(value) : value) : "";
          return (
            <li key={row} className="flex flex-wrap items-center gap-inline px-group py-inline text-sm">
              <AmountInput aria-label="첫 값" decimal negative className="w-32" value={a} onValue={(v) => update(row, 0, v)} />
              {f.words[0]}
              <AmountInput aria-label="둘째 값" decimal negative className="w-32" value={b} onValue={(v) => update(row, 1, v)} />
              {f.words[1]}
              <button
                type="button"
                aria-label="결과 복사"
                disabled={!text}
                onClick={() => void copyText(text.replace(/,/g, ""))}
                className="ml-auto min-w-24 cursor-pointer rounded-md px-inline text-right font-mono text-base font-semibold tabular-nums hover:bg-muted disabled:cursor-default disabled:text-muted-foreground disabled:hover:bg-transparent"
              >
                {ok ? `${text}${f.unit}${f.describe ? ` ${f.describe(value)}` : ""}` : "-"}
              </button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
