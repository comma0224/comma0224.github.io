"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { num } from "@/lib/format";

type Activity = "low" | "mid" | "high";
const ACTIVITIES = [{ value: "low", label: "적음", extra: 0 }, { value: "mid", label: "보통", extra: 350 }, { value: "high", label: "많음", extra: 700 }] as const;
// 몸무게 1kg 에 33ml + 활동량 + 더운 날 500ml, 50ml 단위로
const PER_KG = 33;
const HOT = 500;
const CUP = 200;

export function WaterTool() {
  const [weight, setWeight] = useState("65");
  const [activity, setActivity] = useState<Activity>("mid");
  const [hot, setHot] = useState(false);
  const w = toAmount(weight);
  const ml = w && w > 0 ? Math.round((w * PER_KG + ACTIVITIES.find((a) => a.value === activity)!.extra + (hot ? HOT : 0)) / 50) * 50 : null;

  return (
    <Columns>
      <Section title="입력">
        <Labeled label="몸무게" className="w-32"><AmountInput unit="kg" decimal value={weight} onValue={setWeight} placeholder="0" /></Labeled>
        <Labeled label="활동량"><Segmented label="활동량" options={ACTIVITIES} value={activity} onChange={setActivity} /></Labeled>
        <Check checked={hot} onChange={setHot}>더운 날씨 · 땀을 많이 흘림</Check>
      </Section>
      <Section title="결과">
        {ml !== null && (
          <>
            <Headline label="하루 권장량" value={`${(ml / 1000).toFixed(2)}L`} sub={`${num(ml)}ml`} />
            <InfoList items={[
              [`컵 (${CUP}ml)`, `약 ${Math.ceil(ml / CUP)}잔`],
              ["500ml 생수", `약 ${(ml / 500).toFixed(1)}병`],
              ["깨어 있는 16시간 동안", `1시간에 약 ${Math.round(ml / 16 / 10) * 10}ml`],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
