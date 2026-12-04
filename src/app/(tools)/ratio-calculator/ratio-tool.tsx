"use client";

import { Fragment, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { dec, num } from "@/lib/format";
import { cn } from "@/lib/utils";

type Four = [string, string, string, string];
const NAMES = ["A", "B", "C", "D"];

// 두 수의 가장 간단한 정수비(소수는 10 의 거듭제곱을 곱해 정수로)
function simplest(a: number, b: number) {
  const places = Math.max(...[a, b].map((x) => (String(x).split(".")[1] ?? "").length));
  if (places > 6) return null;
  let x = Math.round(a * 10 ** places);
  let y = Math.round(b * 10 ** places);
  const gcd = (p: number, q: number): number => (q ? gcd(q, p % q) : p);
  const g = gcd(Math.abs(x), Math.abs(y)) || 1;
  x /= g;
  y /= g;
  return `${num(x)} : ${num(y)}`;
}

// 빈 칸 하나를 채운다 — A:B = C:D → A·D = B·C
function solve(v: (number | null)[]) {
  const blank = v.findIndex((x) => x === null);
  if (blank < 0 || v.filter((x) => x === null).length > 1) return null;
  const [a, b, c, d] = v as number[];
  const value = [(b * c) / d, (a * d) / c, (a * d) / b, (b * c) / a][blank];
  return Number.isFinite(value) ? { blank, value } : null;
}

export function RatioTool() {
  const [v, setV] = useState<Four>(["3", "4", "12", ""]);
  const nums = v.map(toAmount);
  const solved = solve(nums);
  const full = solved ? nums.map((x, i) => (i === solved.blank ? solved.value : x!)) : null;

  return (
    <Columns>
      <Section title="비례식" action={<Button size="sm" variant="ghost" onClick={() => setV(["", "", "", ""])}>지우기</Button>}>
        <div className="flex flex-wrap items-center gap-inline font-mono">
          {v.map((x, i) => (
            <Fragment key={i}>
              {i > 0 && <span className="text-muted-foreground">{i === 2 ? "=" : ":"}</span>}
              <AmountInput
                aria-label={NAMES[i]}
                decimal
                className={cn("w-24", solved?.blank === i && "border-primary-text")}
                value={x}
                onValue={(value) => setV(v.map((y, j) => (j === i ? value : y)) as Four)}
                placeholder={solved?.blank === i ? dec(solved.value) : NAMES[i]}
              />
            </Fragment>
          ))}
        </div>
      </Section>
      <Section title="결과">
        {solved && full && (
          <>
            <Headline label={`${NAMES[solved.blank]} 값`} value={dec(solved.value)} sub={`${dec(full[0])} : ${dec(full[1])} = ${dec(full[2])} : ${dec(full[3])}`} />
            <InfoList items={[["가장 간단한 비", simplest(full[0], full[1]) ?? "-"], ["비의 값 (A ÷ B)", dec(full[0] / full[1])]]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
