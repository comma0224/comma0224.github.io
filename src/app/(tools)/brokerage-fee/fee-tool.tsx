"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { formatKo, won } from "@/lib/ko-number";
import { type Deal, dealAmount, fee } from "./fee";

const DEALS = [{ value: "sale", label: "매매" }, { value: "jeonse", label: "전세" }, { value: "monthly", label: "월세" }] as const;

export function FeeTool() {
  const [deal, setDeal] = useState<Deal>("sale");
  const [price, setPrice] = useState("");
  const [rent, setRent] = useState("");
  const [vat, setVat] = useState(false);

  const p = toAmount(price);
  const amount = p === null ? null : dealAmount(deal, p, deal === "monthly" ? toAmount(rent) ?? 0 : 0);
  const result = amount === null ? null : fee(deal, amount);
  const total = result ? Math.floor(result.fee * (vat ? 1.1 : 1)) : 0;
  const priceLabel = deal === "sale" ? "매매가" : deal === "jeonse" ? "전세 보증금" : "보증금";

  return (
    <Columns>
      <Section title="거래">
        <Segmented label="거래 종류" options={DEALS} value={deal} onChange={setDeal} />
        <Labeled label={p ? `${priceLabel} · ${formatKo(p)}원` : priceLabel}><AmountInput className="max-w-48" unit="원" value={price} onValue={setPrice} /></Labeled>
        {deal === "monthly" && <Labeled label="월세"><AmountInput className="max-w-48" unit="원" value={rent} onValue={setRent} /></Labeled>}
        <Check checked={vat} onChange={setVat}>부가세 10% 포함</Check>
      </Section>
      <Section title="결과" action={result && <CopyButton text={String(total)} />}>
        {result && amount !== null && (
          <>
            <Headline label={vat ? "중개보수 상한 (부가세 포함)" : "중개보수 상한"} value={won(total)} />
            <InfoList items={[
              ["거래금액", won(amount)],
              ["상한요율", `${result.rate}%`],
              ["한도액", result.limit === undefined ? "없음" : won(result.limit)],
              ["부가세", vat ? won(total - result.fee) : null],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
