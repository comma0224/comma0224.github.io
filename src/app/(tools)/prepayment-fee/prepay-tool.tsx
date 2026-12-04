"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { addDate, daysBetween, formatDate, localToday, parseDate, toDateString } from "@/lib/day";
import { num } from "@/lib/format";
import { won } from "@/lib/ko-number";
import { useNow } from "@/lib/local-value";

const YEARS = [{ value: "1", label: "1년" }, { value: "2", label: "2년" }, { value: "3", label: "3년" }] as const;

/** 수수료 = 갚는 금액 × 수수료율 × 남은 일수 ÷ 부과 기간 일수(원 아래 버림) */
function calc(amount: number, rate: number, loanDay: number, payDay: number, years: number) {
  const end = addDate(loanDay, years, "year");
  const total = daysBetween(loanDay, end);
  const left = Math.max(0, Math.min(total, daysBetween(payDay, end)));
  return { end, total, left, fee: Math.floor((amount * rate * left) / total / 100) };
}

export function PrepayTool() {
  const now = useNow(60_000);
  const today = now === null ? "" : toDateString(localToday(now));
  const [amount, setAmount] = useState("");
  const [rate, setRate] = useState("1.2");
  const [years, setYears] = useState<"1" | "2" | "3">("3");
  const [loanDate, setLoanDate] = useState("");
  const [payDate, setPayDate] = useState("");

  const a = toAmount(amount);
  const r = toAmount(rate);
  const loanDay = parseDate(loanDate);
  const payDay = parseDate(payDate || today);
  const ready = a !== null && r !== null && loanDay !== null && payDay !== null;
  const reversed = ready && payDay < loanDay;
  const result = ready && !reversed ? calc(a, r, loanDay, payDay, Number(years)) : null;

  return (
    <Columns>
      <Section title="입력">
        <Labeled label="미리 갚을 금액"><AmountInput className="max-w-48" unit="원" value={amount} onValue={setAmount} /></Labeled>
        <Labeled label="중도상환수수료율"><AmountInput className="max-w-24" unit="%" decimal value={rate} onValue={setRate} /></Labeled>
        <Labeled label="수수료 부과 기간"><Segmented label="부과 기간" options={YEARS} value={years} onChange={setYears} /></Labeled>
        <DateField label="대출받은 날" value={loanDate} onChange={setLoanDate} />
        <DateField label="갚을 날" value={payDate || today} onChange={setPayDate} />
      </Section>
      <Section title="결과" action={result && <CopyButton text={String(result.fee)} />}>
        {reversed && <p className="text-sm text-danger">갚을 날이 대출받은 날보다 빨라요..</p>}
        {result && a !== null && (
          <>
            <Headline label="중도상환수수료" value={won(result.fee)} sub={result.left === 0 ? "부과 기간이 지나 수수료가 없어요" : undefined} />
            <InfoList items={[
              ["미리 갚을 금액", won(a)],
              ["수수료율", `${r}%`],
              ["남은 일수", `${num(result.left)}일 / ${num(result.total)}일`],
              ["수수료 면제일", formatDate(result.end)],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
