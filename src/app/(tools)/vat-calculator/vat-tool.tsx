"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { won } from "@/lib/ko-number";

type Mode = "supply" | "total";
const MODES = [{ value: "supply", label: "공급가액으로" }, { value: "total", label: "합계로" }] as const;

// 원 미만 버림 — 공급가액 기준 10%, 합계면 1/11 이 부가세
function calc(mode: Mode, amount: number) {
  if (mode === "supply") {
    const vat = Math.floor(amount * 0.1);
    return { supply: amount, vat, total: amount + vat };
  }
  const vat = Math.floor(amount / 11);
  return { supply: amount - vat, vat, total: amount };
}

export function VatTool() {
  const [mode, setMode] = useState<Mode>("supply");
  const [value, setValue] = useState("");
  const amount = toAmount(value);
  const r = amount === null ? null : calc(mode, amount);

  return (
    <Columns>
      <Section title="금액" action={<Segmented label="기준" options={MODES} value={mode} onChange={setMode} />}>
        <Labeled label={mode === "supply" ? "공급가액 (부가세 별도)" : "합계 (부가세 포함)"}>
          <AmountInput unit="원" className="max-w-60" value={value} onValue={setValue} />
        </Labeled>
      </Section>
      <Section title="결과">
        {r && (
          <>
            <Headline label="부가세 10%" value={won(r.vat)} />
            <InfoList items={[["공급가액", won(r.supply)], ["부가세", won(r.vat)], ["합계", won(r.total)]]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
