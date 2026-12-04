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
import { calculateBenefit, DAILY_MAX, PERIODS } from "./benefit";

const PERIOD_OPTIONS = PERIODS.map((p, i) => ({ value: String(i), label: p }));

export function BenefitTool() {
  const [wage, setWage] = useState("9000000");
  const [days, setDays] = useState("91");
  const [hours, setHours] = useState("8");
  const [period, setPeriod] = useState("1");
  const [senior, setSenior] = useState(false);
  const r = calculateBenefit({ wage3m: toAmount(wage) ?? 0, days3m: toAmount(days) ?? 0, hours: toAmount(hours) ?? 8, period: Number(period), senior });

  return (
    <Columns>
      <Section title="입력">
        <Labeled label="퇴사 전 3개월 세전 임금 합계"><AmountInput className="max-w-48" value={wage} onValue={setWage} unit="원" /></Labeled>
        <div className="flex flex-wrap gap-inline">
          <Labeled label="3개월 날수" className="w-28"><AmountInput value={days} onValue={setDays} unit="일" /></Labeled>
          <Labeled label="하루 근로시간" className="w-28"><AmountInput value={hours} onValue={setHours} unit="시간" /></Labeled>
        </div>
        <Labeled label="고용보험 가입기간"><Pick className="w-48" options={PERIOD_OPTIONS} value={period} onChange={setPeriod} /></Labeled>
        <Check checked={senior} onChange={setSenior}>퇴사일에 50세 이상이거나 장애인</Check>
      </Section>
      <Section title="예상 구직급여">
        <Headline label={`총액 · ${r.days}일`} value={won(r.total)} sub={`한 달(28일) 약 ${won(r.month)}`} />
        <InfoList items={[
          ["1일 평균임금", won(r.averageWage)],
          ["평균임금의 60%", won(r.raw)],
          ["1일 구직급여", `${won(r.daily)}${r.capped === "max" ? " (상한)" : r.capped === "min" ? " (하한)" : ""}`],
          ["받는 날수", `${r.days}일`],
        ]} />
        <p className="text-xs text-muted-foreground">2026년 기준 상한 {won(DAILY_MAX)} · 하한 {won(r.min)}</p>
      </Section>
    </Columns>
  );
}
