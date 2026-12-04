"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { NumTable } from "@/components/kit/num-table";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { num } from "@/lib/format";
import { formatKo, won } from "@/lib/ko-number";
import { cn } from "@/lib/utils";
import { type Method, schedule, totalInterest } from "./loan";

const METHODS = [{ value: "annuity", label: "원리금균등" }, { value: "equal-principal", label: "원금균등" }, { value: "bullet", label: "만기일시" }] as const;
const TERM_UNITS = [{ value: "year", label: "년" }, { value: "month", label: "개월" }] as const;
const MAX_MONTHS = 600;

export function LoanTool() {
  const [amount, setAmount] = useState("100000000");
  const [rate, setRate] = useState("4.5");
  const [term, setTerm] = useState("30");
  const [termUnit, setTermUnit] = useState<"year" | "month">("year");
  const [method, setMethod] = useState<Method>("annuity");

  const p = toAmount(amount);
  const y = toAmount(rate);
  const t = toAmount(term);
  const months = t === null ? 0 : Math.round(termUnit === "year" ? t * 12 : t);
  const error = p === null || y === null || t === null ? ""
    : months < 1 || months > MAX_MONTHS ? `기간은 1개월 ~ ${MAX_MONTHS / 12}년 밖이에요..`
    : y > 100 ? "이자율이 100% 를 넘어요.." : "";
  const ready = p !== null && p > 0 && y !== null && months >= 1 && !error;

  const rows = ready ? schedule(p, y, months, method) : [];
  const interest = totalInterest(rows);
  const compare = ready ? METHODS.map((m) => ({ ...m, interest: totalInterest(schedule(p, y, months, m.value)) })) : [];
  const monthly = !rows.length ? ""
    : method === "annuity" ? won(rows[0].payment)
    : method === "equal-principal" ? `${won(rows[0].payment)} → ${won(rows[rows.length - 1].payment)}`
    : won(rows[0].interest);
  const tsv = ["회차\t상환금\t원금\t이자\t남은 원금", ...rows.map((r) => [r.month, r.payment, r.principal, r.interest, r.balance].join("\t"))].join("\n");

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="대출 조건">
          <Segmented label="상환 방식" options={METHODS} value={method} onChange={setMethod} />
          <Labeled label={p ? `대출 금액 · ${formatKo(p)}원` : "대출 금액"}><AmountInput className="max-w-48" unit="원" value={amount} onValue={setAmount} /></Labeled>
          <Labeled label="연 이자율"><AmountInput className="max-w-24" unit="%" decimal value={rate} onValue={setRate} /></Labeled>
          <Labeled label="기간">
            <span className="flex items-center gap-inline">
              <AmountInput aria-label="기간" className="max-w-24" value={term} onValue={setTerm} />
              <Segmented label="기간 단위" options={TERM_UNITS} value={termUnit} onChange={setTermUnit} />
            </span>
          </Labeled>
        </Section>
        <Section title="결과">
          {error && <p className="text-sm text-danger">{error}</p>}
          {ready && (
            <>
              <Headline label={method === "bullet" ? "월 이자 (마지막 달은 원금 포함)" : method === "equal-principal" ? "월 상환액 (첫 달 → 마지막 달)" : "월 상환액"} value={monthly} />
              <InfoList items={[["총 이자", won(interest)], ["총 상환액", won(p + interest)], ["상환 횟수", `${num(months)}회`]]} />
              <p className="text-sm font-medium">방식별 총 이자</p>
              <InfoList items={compare.map((c) => [c.label, <span key={c.value} className={cn(c.value === method && "font-semibold text-primary-text")}>{won(c.interest)}</span>] as const)} />
            </>
          )}
        </Section>
      </Columns>
      {rows.length > 0 && (
        <Section title="상환표" action={<CopyButton text={tsv} />}>
          <NumTable head={["회차", "상환금", "원금", "이자", "남은 원금"]} rows={rows.map((r) => [r.month, r.payment, r.principal, r.interest, r.balance] as const)} />
        </Section>
      )}
    </div>
  );
}
