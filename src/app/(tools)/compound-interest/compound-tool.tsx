"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { NumTable } from "@/components/kit/num-table";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { won } from "@/lib/ko-number";
import { type Cycle, simulate } from "./compound";

const CYCLES = [{ value: "month", label: "월복리" }, { value: "year", label: "연복리" }] as const;
const MAX_YEARS = 100;

export function CompoundTool() {
  const [initial, setInitial] = useState("10000000");
  const [monthly, setMonthly] = useState("500000");
  const [rate, setRate] = useState("5");
  const [years, setYears] = useState("10");
  const [cycle, setCycle] = useState<Cycle>("month");

  const a = toAmount(initial) ?? 0;
  const m = toAmount(monthly) ?? 0;
  const r = toAmount(rate);
  const n = toAmount(years);
  const valid = r !== null && n !== null && n >= 1 && n <= MAX_YEARS && a + m > 0;
  const rows = valid ? simulate(a, m, r / 100, n, cycle) : [];
  const last = rows.at(-1);

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="조건">
          <Segmented label="복리 주기" options={CYCLES} value={cycle} onChange={setCycle} />
          <FieldGrid>
            <Labeled label="처음 넣을 돈"><AmountInput unit="원" value={initial} onValue={setInitial} placeholder="0" /></Labeled>
            <Labeled label="매달 더 넣을 돈"><AmountInput unit="원" value={monthly} onValue={setMonthly} placeholder="0" /></Labeled>
            <Labeled label="연 수익률"><AmountInput unit="%" decimal value={rate} onValue={setRate} placeholder="0" /></Labeled>
            <Labeled label={`기간 (1~${MAX_YEARS}년)`}><AmountInput unit="년" value={years} onValue={setYears} placeholder="0" /></Labeled>
          </FieldGrid>
        </Section>
        <Section title="결과" action={last && <CopyButton text={String(Math.round(last.balance))} />}>
          {last && (
            <>
              <Headline label={`${n}년 뒤 금액`} value={won(last.balance)} />
              <InfoList items={[
                ["넣은 돈 합계", won(last.principal)],
                ["수익", won(last.balance - last.principal)],
                ["수익률", last.principal ? `${((last.balance / last.principal - 1) * 100).toFixed(1)}%` : "-"],
                ["두 배 걸리는 기간 (72 법칙)", r! > 0 ? `약 ${(72 / r!).toFixed(1)}년` : "-"],
              ]} />
            </>
          )}
        </Section>
      </Columns>
      {last && (
        <Section title="연도별 금액">
          <NumTable head={["기간", "넣은 돈", "수익", "금액"]} rows={rows.map((x) => [`${x.year}년`, x.principal, x.balance - x.principal, x.balance] as const)} />
        </Section>
      )}
    </div>
  );
}
