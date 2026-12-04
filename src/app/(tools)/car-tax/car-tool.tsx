"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { Section } from "@/components/section";
import { won } from "@/lib/ko-number";

// 자동차 취득세 — 지방세법 12조·지방세특례제한법(2026-10 확인). 경차 감면 75만 원(2027년 말까지), 전기·수소차 140만 원(2026년 말까지 — 2027-01 에 연장 여부 확인)
const KINDS = [
  { value: "car", label: "승용차 (비영업용)", rate: 0.07 },
  { value: "light", label: "경차 (1,000cc 미만)", rate: 0.04, relief: 750_000 },
  { value: "van", label: "승합차·화물차 (비영업용)", rate: 0.05 },
  { value: "business", label: "영업용 (택시·렌터카 등)", rate: 0.04 },
  { value: "bike", label: "이륜차 (125cc 초과)", rate: 0.02 },
] as const;
type Kind = (typeof KINDS)[number]["value"];
const EV_RELIEF = 1_400_000;

export function CarTool() {
  const [kind, setKind] = useState<Kind>("car");
  const [price, setPrice] = useState("35000000");
  const [withVat, setWithVat] = useState(true);
  const [ev, setEv] = useState(false);

  const spec = KINDS.find((k) => k.value === kind)!;
  const amount = toAmount(price) ?? 0;
  const base = Math.floor(withVat ? amount / 1.1 : amount);
  const gross = Math.floor((base * spec.rate) / 10) * 10;
  const lightRelief = "relief" in spec ? Math.min(gross, spec.relief) : 0;
  const evRelief = ev && kind !== "bike" ? Math.min(gross - lightRelief, EV_RELIEF) : 0;

  return (
    <Columns>
      <Section title="차량">
        <Labeled label="차 종류"><Pick className="w-60" options={KINDS} value={kind} onChange={setKind} /></Labeled>
        <Labeled label="차량 가격"><AmountInput className="max-w-48" value={price} onValue={setPrice} unit="원" /></Labeled>
        <Check checked={withVat} onChange={setWithVat}>부가세 포함 가격 (새 차 견적가)</Check>
        {kind !== "bike" && <Check checked={ev} onChange={setEv}>전기차·수소차</Check>}
      </Section>
      <Section title="취득세">
        <Headline label="낼 취득세" value={won(gross - lightRelief - evRelief)} />
        <InfoList items={[
          ["과세표준", won(base)],
          ["세율", `${(spec.rate * 100).toFixed(0)}%`],
          ["감면 전 취득세", won(gross)],
          ["경차 감면", lightRelief ? `−${won(lightRelief)}` : null],
          ["전기·수소차 감면", evRelief ? `−${won(evRelief)}` : null],
        ]} />
      </Section>
    </Columns>
  );
}
