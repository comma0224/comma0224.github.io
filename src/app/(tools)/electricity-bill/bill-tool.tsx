"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { won } from "@/lib/ko-number";
import { type BillInput, calculateBill, FUND_RATE, STEPS, TARIFFS, type Voltage } from "./bill";

const SEASONS = [{ value: "normal", label: "봄·가을" }, { value: "summer", label: "여름 (7·8월)" }, { value: "winter", label: "겨울 (12~2월)" }] as const;
const VOLTAGES = [{ value: "low", label: "저압 (주택)" }, { value: "high", label: "고압 (아파트)" }] as const;

export function BillTool() {
  const [kwh, setKwh] = useState("350");
  const [voltage, setVoltage] = useState<Voltage>("low");
  const [season, setSeason] = useState<BillInput["season"]>("normal");
  const [climate, setClimate] = useState("9");
  const [fuel, setFuel] = useState("5");

  const bill = calculateBill({ kwh: toAmount(kwh) ?? 0, voltage, season, climate: toAmount(climate) ?? 0, fuel: toAmount(fuel) ?? 0 });
  const t = TARIFFS[voltage];
  const [s1, s2] = season === "summer" ? STEPS.summer : STEPS.normal;

  return (
    <Columns>
      <Section title="사용량">
        <Labeled label="한 달 사용량"><AmountInput className="max-w-32" value={kwh} onValue={setKwh} unit="kWh" /></Labeled>
        <Labeled label="계절"><Segmented label="계절" options={SEASONS} value={season} onChange={setSeason} /></Labeled>
        <Labeled label="공급 방식"><Segmented label="공급 방식" options={VOLTAGES} value={voltage} onChange={setVoltage} /></Labeled>
        <FieldGrid>
          <Labeled label="기후환경요금"><AmountInput value={climate} onValue={setClimate} decimal unit="원/kWh" /></Labeled>
          <Labeled label="연료비조정요금"><AmountInput value={fuel} onValue={setFuel} decimal negative unit="원/kWh" /></Labeled>
        </FieldGrid>
      </Section>
      <Section title="요금">
        <Headline label={`청구 금액 · 누진 ${bill.step}단계${bill.superUser ? " · 슈퍼유저" : ""}`} value={won(bill.total)} />
        <InfoList items={[
          ["기본요금", won(bill.base)],
          ["전력량요금", won(bill.energy)],
          ["기후환경요금", won(bill.climateFee)],
          ["연료비조정요금", won(bill.fuelFee)],
          ["전기요금계", won(bill.subtotal)],
          ["부가가치세 (10%)", won(bill.vat)],
          [`전력산업기반기금 (${(FUND_RATE * 100).toFixed(1)}%)`, won(bill.fund)],
        ]} />
        <p className="text-xs text-muted-foreground">
          {s1}kWh 까지 {t.rate[0]}원 · {s2}kWh 까지 {t.rate[1]}원 · 그 위 {t.rate[2]}원{season !== "normal" && ` · 1,000kWh 넘으면 ${t.superUser}원`}
        </p>
      </Section>
    </Columns>
  );
}
