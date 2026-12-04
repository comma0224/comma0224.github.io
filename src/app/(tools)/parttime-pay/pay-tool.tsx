"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { dec, num } from "@/lib/format";
import { won } from "@/lib/ko-number";

// 최저임금 — 매년 8월 고시, 다음 해 1월 1일부터. 해가 바뀌면 고친다
const MIN_WAGE = { year: 2026, hourly: 10_320 };
const WEEKS_PER_MONTH = 365 / 7 / 12;
const hours = (n: number) => `${dec(n, 2)}시간`;

export function PayTool() {
  const [wage, setWage] = useState(String(MIN_WAGE.hourly));
  const [dayHours, setDayHours] = useState("5");
  const [days, setDays] = useState("5");

  const w = toAmount(wage);
  const h = toAmount(dayHours);
  const d = toAmount(days);
  const error = h !== null && h > 24 ? "하루 근무시간이 24시간을 넘어요.." : d !== null && d > 7 ? "주 근무일수가 7일을 넘어요.." : "";
  const ready = !!w && !!h && !!d && !error;

  const weekHours = ready ? h * d : 0;
  // 주 15시간 이상이면 주휴수당 — 40시간을 넘게 일해도 8시간까지
  const holidayHours = weekHours >= 15 ? (Math.min(weekHours, 40) / 40) * 8 : 0;
  const weekPay = ready ? (weekHours + holidayHours) * w : 0;
  const monthPay = weekPay * WEEKS_PER_MONTH;

  return (
    <Columns>
      <Section title="근무 조건" action={<Button size="sm" variant="ghost" disabled={wage === String(MIN_WAGE.hourly)} onClick={() => setWage(String(MIN_WAGE.hourly))}>최저시급으로</Button>}>
        <Labeled label={`시급 · ${MIN_WAGE.year}년 최저 ${num(MIN_WAGE.hourly)}원`}><AmountInput className="max-w-32" unit="원" value={wage} onValue={setWage} /></Labeled>
        <Labeled label="하루 근무시간 (휴게 빼고)"><AmountInput className="max-w-24" unit="시간" decimal value={dayHours} onValue={setDayHours} /></Labeled>
        <Labeled label="주 근무일수"><AmountInput className="max-w-24" unit="일" value={days} onValue={setDays} /></Labeled>
        {!!w && w < MIN_WAGE.hourly && <p className="text-sm text-warning">{MIN_WAGE.year}년 최저임금보다 적어요..</p>}
      </Section>
      <Section title="결과">
        {error && <p className="text-sm text-danger">{error}</p>}
        {ready && (
          <>
            <Headline label="예상 월급 (주휴수당 포함, 세전)" value={won(monthPay)} sub={`3.3% 떼면 ${won(monthPay * 0.967)}`} />
            <InfoList items={[
              ["일급", won(h * w)],
              ["주 근무시간", hours(weekHours)],
              ["주휴수당 (주)", holidayHours ? `${won(holidayHours * w)} · ${hours(holidayHours)}` : "없음 (주 15시간 미만)"],
              ["주급", won(weekPay)],
              ["월 근무시간 (주휴 포함)", hours((weekHours + holidayHours) * WEEKS_PER_MONTH)],
              ["연봉 환산", won(monthPay * 12)],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
