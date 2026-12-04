"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { num } from "@/lib/format";

type Pace = "walk" | "run";
// 보폭 = 키 × 비율, 분당 걸음 수, 운동 강도(MET)
const PACES = [{ value: "walk", label: "걷기", stride: 0.415, perMin: 100, met: 3.5 }, { value: "run", label: "달리기", stride: 0.65, perMin: 160, met: 9 }] as const;

export function StepTool() {
  const [steps, setSteps] = useState("10000");
  const [height, setHeight] = useState("170");
  const [weight, setWeight] = useState("65");
  const [pace, setPace] = useState<Pace>("walk");

  const s = toAmount(steps) ?? 0;
  const h = toAmount(height) ?? 0;
  const w = toAmount(weight) ?? 0;
  const p = PACES.find((x) => x.value === pace)!;
  const ok = s > 0 && h > 0 && w > 0;
  const minutes = Math.round(s / p.perMin);
  const kcal = ((p.met * 3.5 * w) / 200) * (s / p.perMin); // MET × 3.5 × kg ÷ 200 × 분

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="걸음" options={PACES} value={pace} onChange={setPace} />
        <div className="flex flex-wrap gap-inline">
          <Labeled label="걸음 수" className="w-32"><AmountInput unit="보" value={steps} onValue={setSteps} placeholder="0" /></Labeled>
          <Labeled label="키" className="w-28"><AmountInput unit="cm" decimal value={height} onValue={setHeight} placeholder="0" /></Labeled>
          <Labeled label="몸무게" className="w-28"><AmountInput unit="kg" decimal value={weight} onValue={setWeight} placeholder="0" /></Labeled>
        </div>
      </Section>
      <Section title="결과">
        {ok && (
          <>
            <Headline label="거리" value={`${((s * h * p.stride) / 100_000).toFixed(2)}km`} />
            <InfoList items={[
              ["보폭", `${Math.round(h * p.stride)}cm`],
              ["걸린 시간", `약 ${minutes >= 60 ? `${Math.floor(minutes / 60)}시간 ` : ""}${minutes % 60}분`],
              ["소모 열량", `약 ${num(Math.round(kcal))}kcal`],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
