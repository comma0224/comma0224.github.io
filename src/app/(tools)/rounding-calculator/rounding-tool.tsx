"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyRows } from "@/components/kit/copy-rows";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { dec } from "@/lib/format";

// 자리 — 10의 거듭제곱 지수(-2 = 소수 둘째 자리, 1 = 10원)
const UNITS = [
  { value: "-2", label: "소수 둘째" },
  { value: "-1", label: "소수 첫째" },
  { value: "0", label: "1원" },
  { value: "1", label: "10원" },
  { value: "2", label: "100원" },
  { value: "3", label: "1,000원" },
  { value: "4", label: "10,000원" },
] as const;
const METHODS: [string, (n: number) => number][] = [["반올림", Math.round], ["올림", Math.ceil], ["버림 (절사)", Math.floor]];

// 지수 표기로 자리를 옮겨 계산 — 0.1 + 0.2 같은 부동소수 오차를 피한다
const roundTo = (value: number, exp: number, fn: (n: number) => number) => Number(`${fn(Number(`${value}e${-exp}`))}e${exp}`);

export function RoundingTool() {
  const [value, setValue] = useState("");
  const [exp, setExp] = useState<(typeof UNITS)[number]["value"]>("1");
  const amount = toAmount(value);
  const e = Number(exp);
  const places = Math.max(0, -e);

  return (
    <Columns>
      <Section title="입력">
        <Labeled label="금액·숫자"><AmountInput decimal negative className="max-w-60" maxLength={24} value={value} onValue={setValue} /></Labeled>
        <Labeled label="맞출 자리"><Segmented label="맞출 자리" options={UNITS} value={exp} onChange={setExp} /></Labeled>
      </Section>
      <Section title="결과">
        {amount !== null && <CopyRows rows={METHODS.map(([label, fn]) => [label, dec(roundTo(amount, e, fn), places, places)])} />}
      </Section>
    </Columns>
  );
}
