"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Input } from "@/components/ui/input";
import { calc, decimal, type Frac, mixed, type Op, parseFrac, show } from "./frac";

const OPS = (["+", "-", "×", "÷"] as const).map((o) => ({ value: o, label: o }));

export function FracTool() {
  const [a, setA] = useState("1/2");
  const [b, setB] = useState("1/3");
  const [op, setOp] = useState<Op>("+");

  let result: Frac | null = null;
  let error = "";
  try {
    const fa = parseFrac(a);
    const fb = parseFrac(b);
    if (a.trim() && !fa) error = "첫째 수를 읽지 못했어요..";
    else if (b.trim() && !fb) error = "둘째 수를 읽지 못했어요..";
    else if (fa && fb) result = calc(fa, fb, op);
  } catch (e) {
    error = (e as Error).message;
  }

  return (
    <Columns>
      <Section title="계산">
        <div className="flex flex-wrap items-center gap-inline">
          <Input aria-label="첫째 수" className="h-8 w-28 text-center font-mono" value={a} placeholder="3/4" onChange={(e) => setA(e.target.value)} />
          <Segmented label="연산" options={OPS} value={op} onChange={setOp} />
          <Input aria-label="둘째 수" className="h-8 w-28 text-center font-mono" value={b} placeholder="1 2/3" onChange={(e) => setB(e.target.value)} />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
      </Section>
      <Section title="결과">
        {result && (
          <>
            <Headline label={`${a.trim()} ${op} ${b.trim()}`} value={show(result)} />
            <InfoList items={[["대분수", mixed(result) ?? "-"], ["소수", <span key="d" className="font-mono">{decimal(result)}</span>]]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
