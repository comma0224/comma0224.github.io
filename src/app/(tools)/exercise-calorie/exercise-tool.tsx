"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { SimpleTable } from "@/components/kit/simple-table";
import { Section } from "@/components/section";
import { num } from "@/lib/format";

// 운동 강도(MET) — 2011 Compendium of Physical Activities 대표값
const ACTIVITIES: [string, number][] = [
  ["걷기 (보통, 시속 4.8km)", 3.5], ["빠르게 걷기 (시속 6.4km)", 5.0], ["달리기 (시속 8km)", 8.3], ["달리기 (시속 10km)", 9.8],
  ["자전거 (시속 16~19km)", 6.8], ["실내 자전거 (보통)", 6.8], ["수영 (자유형, 보통)", 5.8], ["줄넘기 (보통)", 11.8],
  ["등산", 6.0], ["계단 오르기 (빠르게)", 8.8], ["근력 운동 (보통)", 3.5], ["요가", 2.5], ["필라테스", 3.0], ["에어로빅", 7.3],
  ["배드민턴", 5.5], ["테니스", 7.3], ["축구", 7.0], ["농구", 6.5], ["골프 (걸으며)", 4.8], ["집안 청소", 3.3],
];
/** kcal = MET × 3.5 × 몸무게(kg) ÷ 200 × 분 */
const kcal = (met: number, kg: number, min: number) => (met * 3.5 * kg * min) / 200;

export function ExerciseTool() {
  const [weight, setWeight] = useState("65");
  const [minutes, setMinutes] = useState("30");
  const kg = toAmount(weight);
  const min = toAmount(minutes);

  return (
    <Columns>
      <Section title="조건">
        <FieldGrid>
          <Labeled label="몸무게"><AmountInput unit="kg" decimal value={weight} onValue={setWeight} placeholder="0" /></Labeled>
          <Labeled label="운동 시간"><AmountInput unit="분" value={minutes} onValue={setMinutes} placeholder="0" /></Labeled>
        </FieldGrid>
      </Section>
      <Section title="소모 칼로리">
        {kg && min ? (
          <SimpleTable head={["운동", "MET", "칼로리"]} rows={ACTIVITIES.map(([name, met]) => [name, <span key="m" className="font-mono text-muted-foreground">{met}</span>, <span key="k" className="font-mono whitespace-nowrap">{num(Math.round(kcal(met, kg, min)))}kcal</span>])} />
        ) : null}
      </Section>
    </Columns>
  );
}
