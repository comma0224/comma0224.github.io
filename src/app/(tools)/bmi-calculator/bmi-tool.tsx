"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { dec, num } from "@/lib/format";
import { cn } from "@/lib/utils";

type Sex = "male" | "female";
const SEXES = [{ value: "male", label: "남성" }, { value: "female", label: "여성" }] as const;
// 대한비만학회 비만 진단 기준(2022)
const LEVELS = [
  { max: 18.5, label: "저체중" }, { max: 23, label: "정상" }, { max: 25, label: "비만 전 단계" },
  { max: 30, label: "1단계 비만" }, { max: 35, label: "2단계 비만" }, { max: Infinity, label: "3단계 비만" },
];
const ACTIVITIES = [
  { value: "1.2", label: "거의 안 움직여요 (사무직)" },
  { value: "1.375", label: "가벼운 운동 (주 1~3회)" },
  { value: "1.55", label: "보통 운동 (주 3~5회)" },
  { value: "1.725", label: "많은 운동 (주 6~7회)" },
  { value: "1.9", label: "아주 많은 운동 (육체노동·하루 2회)" },
];
const one = (n: number) => dec(n, 1);
const kcal = (n: number) => `${num(Math.round(n))}kcal`;

export function BmiTool() {
  const [sex, setSex] = useState<Sex>("male");
  const [age, setAge] = useState("30");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [activity, setActivity] = useState("1.375");

  const a = toAmount(age);
  const h = toAmount(height);
  const w = toAmount(weight);
  const error = h !== null && (h < 50 || h > 250) ? "키가 50~250cm 밖이에요.." : w !== null && (w < 10 || w > 400) ? "몸무게가 10~400kg 밖이에요.." : "";
  const ready = !!h && !!w && !error;
  const m = (h ?? 0) / 100;
  const bmi = ready ? w / (m * m) : 0;
  const level = LEVELS.findIndex((l) => bmi < l.max);
  // 기초대사량 — Mifflin-St Jeor
  const bmr = ready && a ? 10 * w + 6.25 * h - 5 * a + (sex === "male" ? 5 : -161) : null;
  const keep = bmr === null ? null : bmr * Number(activity);

  return (
    <Columns>
      <Section title="내 정보">
        <Segmented label="성별" options={SEXES} value={sex} onChange={setSex} />
        <div className="flex flex-wrap gap-inline">
          <Labeled label="나이" className="w-24"><AmountInput unit="세" value={age} onValue={setAge} /></Labeled>
          <Labeled label="키" className="w-28"><AmountInput unit="cm" decimal value={height} onValue={setHeight} /></Labeled>
          <Labeled label="몸무게" className="w-28"><AmountInput unit="kg" decimal value={weight} onValue={setWeight} /></Labeled>
        </div>
        <Labeled label="활동량"><Pick className="max-w-72" options={ACTIVITIES} value={activity} onChange={setActivity} /></Labeled>
      </Section>
      <Section title="결과">
        {error && <p className="text-sm text-danger">{error}</p>}
        {ready && (
          <>
            <Headline label="BMI" value={one(bmi)} sub={LEVELS[level].label} />
            <div className="@container">
              <ol className="grid grid-cols-3 gap-tight @md:grid-cols-6" aria-label="비만도 단계">
                {LEVELS.map((l, i) => (
                  <li key={l.label} aria-current={i === level || undefined} className={cn("flex flex-col items-center gap-tight rounded-md border px-tight py-inline text-center text-xs break-keep", i === level ? "border-primary-text bg-primary-soft font-semibold text-primary-text" : "text-muted-foreground")}>
                    <span>{l.label}</span>
                    <span className="font-mono tabular-nums">{i === 0 ? `~${l.max}` : l.max === Infinity ? `${LEVELS[i - 1].max}~` : `${LEVELS[i - 1].max}~${l.max}`}</span>
                  </li>
                ))}
              </ol>
            </div>
            <InfoList items={[
              ["표준 체중", `${one((sex === "male" ? 22 : 21) * m * m)}kg`],
              ["정상 체중 범위", `${one(18.5 * m * m)} ~ ${one(22.9 * m * m)}kg`],
              ["기초대사량", bmr === null ? null : kcal(bmr)],
              ["유지 칼로리", keep === null ? null : kcal(keep)],
              ["감량 목표 칼로리", keep === null ? null : `${kcal(keep - 500)} ~ ${kcal(keep - 300)}`],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
