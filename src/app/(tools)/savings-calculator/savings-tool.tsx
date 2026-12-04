"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { NumTable } from "@/components/kit/num-table";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { won } from "@/lib/ko-number";
import { at, type Interest, type Product } from "./savings";

type Tax = "normal" | "preferential" | "free";
const PRODUCTS = [{ value: "installment", label: "적금" }, { value: "deposit", label: "예금" }] as const;
const INTERESTS = [{ value: "simple", label: "단리" }, { value: "compound", label: "월복리" }] as const;
// 일반: 소득세 14% + 지방소득세 1.4% · 세금우대: 9% + 농특세 0.5%(2015년 전 가입 통장만)
const TAXES = [{ value: "normal", label: "일반과세 15.4%", rate: 0.154 }, { value: "preferential", label: "세금우대 9.5%", rate: 0.095 }, { value: "free", label: "비과세", rate: 0 }] as const;
const MAX_MONTHS = 600;

export function SavingsTool() {
  const [product, setProduct] = useState<Product>("installment");
  const [interest, setInterest] = useState<Interest>("simple");
  const [tax, setTax] = useState<Tax>("normal");
  const [amount, setAmount] = useState("500000");
  const [months, setMonths] = useState("12");
  const [rate, setRate] = useState("3.5");

  const a = toAmount(amount);
  const n = toAmount(months);
  const y = toAmount(rate);
  const error = n !== null && (n < 1 || n > MAX_MONTHS) ? `기간은 1 ~ ${MAX_MONTHS}개월 밖이에요..` : y !== null && y > 100 ? "이자율이 100% 를 넘어요.." : "";
  const ready = !!a && !!n && y !== null && !error;
  const r = (y ?? 0) / 100 / 12;
  const taxRate = TAXES.find((t) => t.value === tax)!.rate;
  const final = ready ? at(product, interest, a, r, n) : null;
  // 1년 이하는 달마다, 넘으면 해마다 + 마지막 달
  const marks = ready ? Array.from({ length: n }, (_, i) => i + 1).filter((m) => n <= 12 || m % 12 === 0 || m === n) : [];

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="조건">
          <Segmented label="상품" options={PRODUCTS} value={product} onChange={setProduct} />
          <Labeled label={product === "installment" ? "월 납입액" : "예치 금액"}><AmountInput className="max-w-48" unit="원" value={amount} onValue={setAmount} /></Labeled>
          <Labeled label="기간"><AmountInput className="max-w-24" unit="개월" value={months} onValue={setMonths} /></Labeled>
          <Labeled label="연 이자율"><AmountInput className="max-w-24" unit="%" decimal value={rate} onValue={setRate} /></Labeled>
          <Segmented label="이자 방식" options={INTERESTS} value={interest} onChange={setInterest} />
          <Segmented label="세금" options={TAXES} value={tax} onChange={setTax} />
        </Section>
        <Section title="결과">
          {error && <p className="text-sm text-danger">{error}</p>}
          {final && (
            <>
              <Headline label="만기 수령액 (세후)" value={won(final.principal + final.interest * (1 - taxRate))} />
              <InfoList items={[
                ["원금 합계", won(final.principal)],
                ["세전 이자", won(final.interest)],
                ["이자 과세", taxRate ? `−${won(final.interest * taxRate)}` : "없음"],
                ["세후 이자", won(final.interest * (1 - taxRate))],
              ]} />
            </>
          )}
        </Section>
      </Columns>
      {final && (
        <Section title="기간별 금액">
          <NumTable head={["기간", "원금", "세전 이자", "세후 합계"]} rows={marks.map((m) => {
            const v = at(product, interest, a!, r, m);
            return [m % 12 === 0 && n! > 12 ? `${m / 12}년` : `${m}개월`, v.principal, v.interest, v.principal + v.interest * (1 - taxRate)] as const;
          })} />
        </Section>
      )}
    </div>
  );
}
