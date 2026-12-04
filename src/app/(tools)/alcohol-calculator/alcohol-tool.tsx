"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { TimeField } from "@/components/date-time";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { pad2 } from "@/lib/format";

// 자주 마시는 술 한 잔(병)
const DRINKS = [
  { name: "소주 1병", ml: 360, abv: 16.5 }, { name: "소주 1잔", ml: 50, abv: 16.5 },
  { name: "맥주 500cc", ml: 500, abv: 4.5 }, { name: "맥주 1캔(355)", ml: 355, abv: 4.5 },
  { name: "막걸리 1병", ml: 750, abv: 6 }, { name: "와인 1잔", ml: 150, abv: 13 },
  { name: "위스키 1잔", ml: 30, abv: 40 }, { name: "하이볼 1잔", ml: 350, abv: 7 },
];
interface Drink { name: string; ml: string; abv: string; count: number }
type Sex = "male" | "female";
const SEXES = [{ value: "male", label: "남성" }, { value: "female", label: "여성" }] as const;

// 위드마크 공식 — 혈중알코올농도(%) = 알코올(g) × 흡수율 / (10 × 몸무게 × 성별 계수), 시간당 0.015% 씩 준다(경찰 적용값)
const DENSITY = 0.7894;
const ABSORB = 0.7;
const R: Record<Sex, number> = { male: 0.86, female: 0.64 };
const DECAY = 0.015;
const LIMITS = [{ bac: 0.08, label: "면허 취소 기준 (0.08%)" }, { bac: 0.03, label: "면허 정지 기준 (0.03%)" }];

const hoursText = (h: number) => {
  const total = Math.ceil(h * 60);
  return total <= 0 ? "지금" : `${Math.floor(total / 60)}시간 ${total % 60}분`;
};

export function AlcoholTool() {
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [weight, setWeight] = useState("70");
  const [sex, setSex] = useState<Sex>("male");
  const [start, setStart] = useState("");

  const add = (d: (typeof DRINKS)[number]) => setDrinks((list) => {
    const same = list.findIndex((x) => x.name === d.name);
    return same >= 0 ? list.map((x, i) => (i === same ? { ...x, count: x.count + 1 } : x)) : [...list, { name: d.name, ml: String(d.ml), abv: String(d.abv), count: 1 }];
  });
  const update = (i: number, patch: Partial<Drink>) => setDrinks((list) => list.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const remove = (i: number) => setDrinks((list) => list.filter((_, j) => j !== i));

  const grams = drinks.reduce((sum, d) => sum + (Number(d.ml) || 0) * ((Number(d.abv) || 0) / 100) * DENSITY * d.count, 0);
  const kg = toAmount(weight) ?? 0;
  const peak = grams > 0 && kg >= 20 ? (grams * ABSORB) / (10 * kg * R[sex]) : null;

  // 시작 시각 + 걸리는 시간 → ' (다음날 03:20)'
  const at = (hours: number) => {
    const m = /^(\d{2}):(\d{2})$/.exec(start);
    if (!m) return "";
    const minutes = Number(m[1]) * 60 + Number(m[2]) + Math.ceil(hours * 60);
    const day = Math.floor(minutes / 1440);
    return ` (${day === 0 ? "" : day === 1 ? "다음날 " : `${day}일 뒤 `}${pad2(Math.floor((minutes % 1440) / 60))}:${pad2(minutes % 60)})`;
  };

  return (
    <Columns>
      <Section title="마신 술" action={<Button size="sm" variant="ghost" disabled={!drinks.length} onClick={() => setDrinks([])}>지우기</Button>}>
        <div className="flex flex-wrap gap-tight">
          {DRINKS.map((d) => <Button key={d.name} size="sm" variant="outline" onClick={() => add(d)}><Plus />{d.name}</Button>)}
        </div>
        {drinks.length > 0 && (
          <ul className="flex flex-col divide-y rounded-md border text-sm">
            {drinks.map((d, i) => (
              <li key={i} className="flex flex-wrap items-center gap-inline px-inline py-tight">
                <span className="min-w-24 flex-1 font-medium">{d.name}</span>
                <AmountInput aria-label={`${d.name} 용량`} className="w-16" unit="ml" value={d.ml} onValue={(ml) => update(i, { ml })} />
                <AmountInput aria-label={`${d.name} 도수`} className="w-14" unit="%" decimal value={d.abv} onValue={(abv) => update(i, { abv })} />
                <span className="flex items-center gap-tight">
                  <Button size="icon-sm" variant="outline" aria-label={`${d.name} 하나 빼기`} onClick={() => (d.count > 1 ? update(i, { count: d.count - 1 }) : remove(i))}><Minus /></Button>
                  <span className="w-6 text-center font-mono tabular-nums">{d.count}</span>
                  <Button size="icon-sm" variant="outline" aria-label={`${d.name} 하나 더`} onClick={() => update(i, { count: d.count + 1 })}><Plus /></Button>
                </span>
                <RemoveButton label={`${d.name} 빼기`} onClick={() => remove(i)} />
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-end gap-group">
          <Labeled label="몸무게" className="w-24"><AmountInput unit="kg" decimal value={weight} onValue={setWeight} /></Labeled>
          <Segmented label="성별" options={SEXES} value={sex} onChange={setSex} />
          <TimeField label="마시기 시작한 시각 (선택)" value={start} onChange={setStart} />
        </div>
      </Section>
      <Section title="결과">
        {peak !== null && (
          <>
            <Headline label="최고 혈중알코올농도 (추정)" value={`${peak.toFixed(3)}%`} sub={`순수 알코올 ${grams.toFixed(1)}g`} />
            <InfoList items={[
              ...LIMITS.filter((l) => peak > l.bac).map((l) => [`${l.label} 아래로`, hoursText((peak - l.bac) / DECAY) + at((peak - l.bac) / DECAY)] as const),
              ["완전히 분해 (0%)", hoursText(peak / DECAY) + at(peak / DECAY)],
            ]} />
            <Notice>추정치예요. 술을 마셨다면 시간이 지나도 운전하지 마세요</Notice>
          </>
        )}
      </Section>
    </Columns>
  );
}
