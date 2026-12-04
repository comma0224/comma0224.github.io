"use client";

import { useState } from "react";
import { Check } from "@/components/form";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { num } from "@/lib/format";
import { won } from "@/lib/ko-number";
import { calcSalary, type SalaryInput } from "@/lib/salary";
import { cn } from "@/lib/utils";

const WITHHOLDING = [{ value: "0.8", label: "80%" }, { value: "1", label: "100%" }, { value: "1.2", label: "120%" }] as const;
// 연봉별 표 — 2,000만~1억(500만 단위)
const TABLE_ANNUALS = Array.from({ length: 17 }, (_, i) => 20_000_000 + i * 5_000_000);

export function SalaryTool() {
  const [annual, setAnnual] = useState("40000000");
  const [severance, setSeverance] = useState(false);
  const [nonTaxable, setNonTaxable] = useState("200000");
  const [family, setFamily] = useState("1");
  const [children, setChildren] = useState("0");
  const [rate, setRate] = useState<"0.8" | "1" | "1.2">("1");

  const fam = Math.max(1, Math.floor(toAmount(family) ?? 1));
  const input = (a: number): SalaryInput => ({
    annual: a,
    severanceIncluded: severance,
    nonTaxable: toAmount(nonTaxable) ?? 0,
    family: fam,
    children: Math.min(fam - 1, Math.max(0, Math.floor(toAmount(children) ?? 0))),
    withholdingRate: Number(rate) as SalaryInput["withholdingRate"],
  });
  const a = toAmount(annual) ?? 0;
  const r = a > 0 ? calcSalary(input(a)) : null;

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="입력">
          <Labeled label="연봉 (세전)"><AmountInput className="max-w-60" unit="원" value={annual} onValue={setAnnual} /></Labeled>
          <Check checked={severance} onChange={setSeverance}>퇴직금 포함 연봉 (13으로 나눠요)</Check>
          <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
            <Labeled label="월 비과세 (식대 등)" className="w-40"><AmountInput unit="원" value={nonTaxable} onValue={setNonTaxable} /></Labeled>
            <Labeled label="공제대상가족 (본인 포함)" className="w-40"><AmountInput unit="명" value={family} onValue={setFamily} /></Labeled>
            <Labeled label="그중 8~20세 자녀" className="w-32"><AmountInput unit="명" value={children} onValue={setChildren} /></Labeled>
          </div>
          <Labeled label="원천징수 비율"><Segmented label="원천징수 비율" options={WITHHOLDING} value={rate} onChange={setRate} /></Labeled>
        </Section>
        <Section title="결과">
          {r && (
            <>
              <Headline label="월 실수령액" value={won(r.net)} sub={`1년 ${won(r.net * 12)} (월 × 12${severance ? ", 퇴직금 빼고" : ""})`} />
              <InfoList items={[
                ["월급 (세전)", won(r.monthly)],
                ["국민연금", won(r.pension)],
                ["건강보험", won(r.health)],
                ["장기요양", won(r.care)],
                ["고용보험", won(r.employment)],
                ["소득세", won(r.incomeTax)],
                ["지방소득세", won(r.localTax)],
                ["공제 합계", won(r.deduction)],
              ]} />
            </>
          )}
        </Section>
      </Columns>
      <Section title="연봉별 실수령액">
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b text-muted-foreground"><th className="py-tight text-left font-normal">연봉</th><th className="py-tight text-right font-normal">월 공제</th><th className="py-tight text-right font-normal">월 실수령</th></tr></thead>
          <tbody>
            {TABLE_ANNUALS.map((x) => {
              const s = calcSalary(input(x));
              return (
                <tr key={x} className={cn("border-b font-mono last:border-0", Math.abs(x - a) < 2_500_000 && "bg-primary-soft font-semibold")}>
                  <td className="py-tight">{num(x / 10_000)}만</td>
                  <td className="py-tight text-right">{won(s.deduction)}</td>
                  <td className="py-tight text-right">{won(s.net)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
