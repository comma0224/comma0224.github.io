"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { won } from "@/lib/ko-number";
import { calcSalary } from "@/lib/salary";
import { calculateYearEnd, type TaxInput } from "./tax";

type Form = Record<keyof TaxInput, string>;
const START: Form = {
  salary: "50000000", prepaid: "", dependents: "1", children: "0", children8: "0", pension: "", insurance: "",
  credit: "15000000", debit: "5000000", market: "1000000", retirement: "0", rent: "0", medicalSelf: "0", medicalOther: "0", protection: "0",
};
const GROUPS: { title: string; fields: [keyof TaxInput, string, string][] }[] = [
  { title: "급여", fields: [["salary", "총급여 (비과세 빼고)", "원"], ["prepaid", "이미 낸 소득세 (지방세 빼고)", "원"], ["pension", "국민연금 (본인 부담)", "원"], ["insurance", "건강·장기요양·고용보험 (본인 부담)", "원"]] },
  { title: "가족", fields: [["dependents", "기본공제 대상 (본인 포함)", "명"], ["children", "자녀 수", "명"], ["children8", "그중 8세 이상", "명"]] },
  { title: "공제 항목", fields: [
    ["credit", "신용카드", "원"], ["debit", "체크카드·현금영수증", "원"], ["market", "전통시장·대중교통", "원"], ["retirement", "연금저축·IRP 납입", "원"],
    ["rent", "월세 1년 합계 (무주택 세대주)", "원"], ["medicalSelf", "의료비 (본인·6세 이하·65세 이상·장애인)", "원"], ["medicalOther", "의료비 (그 밖 가족)", "원"], ["protection", "보장성 보험료", "원"],
  ] },
];

/** 4대보험·이미 낸 소득세를 연봉으로 어림(간이세액표) */
function withSalary(form: Form): Form {
  const n = (k: keyof TaxInput) => toAmount(form[k]) ?? 0;
  const s = calcSalary({ annual: n("salary"), severanceIncluded: false, nonTaxable: 0, family: Math.max(1, n("dependents")), children: n("children8"), withholdingRate: 1 });
  return { ...form, pension: String(s.pension * 12), insurance: String((s.health + s.care + s.employment) * 12), prepaid: String(s.incomeTax * 12) };
}

export function TaxTool() {
  const [form, setForm] = useState<Form>(() => withSalary(START));
  const input = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, toAmount(v) ?? 0])) as unknown as TaxInput;
  const r = calculateYearEnd(input);
  const total = r.refund + r.localRefund;

  return (
    <Columns>
      <Section title="입력" action={<Button size="sm" variant="outline" onClick={() => setForm(withSalary(form))}>연봉으로 채우기</Button>}>
        {GROUPS.map((g) => (
          <div key={g.title} className="flex flex-col gap-inline">
            <p className="text-sm font-semibold">{g.title}</p>
            <FieldGrid>
              {g.fields.map(([key, label, unit]) => (
                <Labeled key={key} label={label}><AmountInput value={form[key]} onValue={(v) => setForm({ ...form, [key]: v })} unit={unit} /></Labeled>
              ))}
            </FieldGrid>
          </div>
        ))}
      </Section>
      <Section title="결과">
        <Headline label={total >= 0 ? "돌려받을 돈 (지방소득세 포함)" : "더 낼 돈 (지방소득세 포함)"} value={won(Math.abs(total))} sub={`소득세 ${won(Math.abs(r.refund))} + 지방소득세 ${won(Math.abs(r.localRefund))}`} />
        <InfoList items={[
          ["근로소득공제", won(r.earned)],
          ["근로소득금액", won(r.income)],
          ["인적공제", won(r.personal)],
          ["신용카드 등 공제", won(r.card)],
          ["과세표준", won(r.base)],
          ["산출세액", won(r.calculated)],
          ["의료비 세액공제", r.medical ? won(r.medical) : null],
          ["보험료 세액공제", r.protection ? won(r.protection) : null],
          ["세액공제 합계", won(r.credits)],
          ["결정세액", won(r.decided)],
          ["이미 낸 소득세", won(input.prepaid)],
        ]} />
        <p className="text-xs text-muted-foreground">{r.standard ? "표준세액공제(13만 원)가 더 유리해요" : "보험료·의료비·월세 공제가 더 유리해요"}</p>
      </Section>
    </Columns>
  );
}
