"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { num } from "@/lib/format";
import { won } from "@/lib/ko-number";

export function FuelTool() {
  const [distance, setDistance] = useState("");
  const [efficiency, setEfficiency] = useState("12");
  const [price, setPrice] = useState("");
  const [people, setPeople] = useState("1");
  const [round, setRound] = useState(false);

  const d = toAmount(distance);
  const e = toAmount(efficiency);
  const p = toAmount(price);
  const n = Math.max(1, Math.floor(toAmount(people) ?? 1));
  const km = d && d > 0 ? d * (round ? 2 : 1) : null;
  const liters = km !== null && e ? km / e : null;
  const cost = liters !== null && p !== null ? liters * p : null;

  return (
    <Columns>
      <Section title="조건">
        <FieldGrid>
          <Labeled label="거리 (편도)"><AmountInput unit="km" decimal value={distance} onValue={setDistance} /></Labeled>
          <Labeled label="연비"><AmountInput unit="km/L" decimal value={efficiency} onValue={setEfficiency} /></Labeled>
          <Labeled label="기름값 (1L)"><AmountInput unit="원" value={price} onValue={setPrice} /></Labeled>
          <Labeled label="나눌 사람"><AmountInput unit="명" value={people} onValue={setPeople} /></Labeled>
        </FieldGrid>
        <Check checked={round} onChange={setRound}>왕복</Check>
      </Section>
      <Section title="결과">
        {cost !== null && km !== null && liters !== null && (
          <>
            <Headline label={round ? "유류비 (왕복)" : "유류비"} value={won(cost)} sub={n > 1 ? `한 사람 ${won(cost / n)}` : undefined} />
            <InfoList items={[["달릴 거리", `${num(km)}km`], ["필요한 기름", `${liters.toFixed(1)}L`], ["1km 당", won(cost / km)]]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
