"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { dec, num } from "@/lib/format";

type Mode = "rate" | "price";
const MODES = [{ value: "rate", label: "할인율로" }, { value: "price", label: "할인가로" }] as const;
const won = (n: number) => `${num(Math.round(n))}원`;

export function DiscountTool() {
  const [mode, setMode] = useState<Mode>("rate");
  const [orig, setOrig] = useState("50000");
  const [rate, setRate] = useState("30");
  const [extra, setExtra] = useState("");
  const [paid, setPaid] = useState("");

  const o = toAmount(orig) ?? 0;
  let result: React.ReactNode = null;
  let error = "";
  if (o > 0 && mode === "rate") {
    const r1 = toAmount(rate) ?? 0;
    const r2 = toAmount(extra) ?? 0;
    if (r1 > 100 || r2 > 100) error = "할인율은 100% 를 넘을 수 없어요..";
    else {
      // 추가 할인은 먼저 깎은 값에 다시(30% + 10% = 37%)
      const final = o * (1 - r1 / 100) * (1 - r2 / 100);
      result = (
        <>
          <Headline label="최종 가격" value={won(final)} />
          <InfoList items={[["할인 금액", won(o - final)], ["모두 합친 할인율", r2 ? `${dec((1 - final / o) * 100, 2)}%` : null]]} />
        </>
      );
    }
  } else if (o > 0 && toAmount(paid) !== null) {
    const p = toAmount(paid)!;
    if (p > o) error = "할인된 가격이 원래 가격보다 커요..";
    else result = (
      <>
        <Headline label="할인율" value={`${dec(((o - p) / o) * 100, 2)}%`} />
        <InfoList items={[["할인 금액", won(o - p)]]} />
      </>
    );
  }

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="계산" options={MODES} value={mode} onChange={setMode} />
        <FieldGrid>
          <Labeled label="원래 가격"><AmountInput unit="원" value={orig} onValue={setOrig} placeholder="50000" /></Labeled>
          {mode === "rate" ? (
            <>
              <Labeled label="할인율"><AmountInput unit="%" decimal value={rate} onValue={setRate} placeholder="30" /></Labeled>
              <Labeled label="추가 할인율"><AmountInput unit="%" decimal value={extra} onValue={setExtra} placeholder="0" /></Labeled>
            </>
          ) : (
            <Labeled label="할인된 가격"><AmountInput unit="원" value={paid} onValue={setPaid} placeholder="35000" /></Labeled>
          )}
        </FieldGrid>
      </Section>
      <Section title="결과">
        {error ? <p className="text-sm text-danger">{error}</p> : result}
      </Section>
    </Columns>
  );
}
