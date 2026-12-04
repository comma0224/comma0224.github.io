"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/format";

// 고교 내신 상대평가 — 등급별 누적 비율(%) 상한. 9등급: 2024년 고2 이상, 5등급: 2025년 고1부터(2028 대입)
const SYSTEMS = {
  five: { label: "5등급제", cuts: [10, 34, 66, 90, 100] },
  nine: { label: "9등급제", cuts: [4, 11, 23, 40, 60, 77, 89, 96, 100] },
} as const;
type System = keyof typeof SYSTEMS;
const SYSTEM_OPTIONS = (Object.keys(SYSTEMS) as System[]).map((s) => ({ value: s, label: SYSTEMS[s].label }));

/** 석차 백분율 = (석차 + (동석차 인원 − 1) / 2) / 수강자 수 × 100 */
const percentile = (rank: number, ties: number, students: number) => ((rank + (Math.max(1, ties) - 1) / 2) / students) * 100;

interface Row { id: number; name: string; credits: string; grade: string }
let nextId = 4;

export function GradeTool() {
  const [system, setSystem] = useState<System>("five");
  const [rank, setRank] = useState("12");
  const [ties, setTies] = useState("1");
  const [students, setStudents] = useState("150");
  const [rows, setRows] = useState<Row[]>([
    { id: 1, name: "국어", credits: "4", grade: "2" },
    { id: 2, name: "수학", credits: "4", grade: "1" },
    { id: 3, name: "영어", credits: "4", grade: "3" },
  ]);

  const cuts: readonly number[] = SYSTEMS[system].cuts;
  const n = toAmount(students) ?? 0;
  const r = toAmount(rank) ?? 0;
  const valid = n > 0 && r >= 1 && r <= n;
  const pct = valid ? percentile(r, toAmount(ties) ?? 1, n) : 0;
  const grade = valid ? cuts.findIndex((cut) => pct <= cut) + 1 : 0;

  const filled = rows.filter((x) => Number(x.credits) > 0 && Number(x.grade) > 0);
  const creditSum = filled.reduce((s, x) => s + Number(x.credits), 0);
  const average = creditSum ? filled.reduce((s, x) => s + Number(x.credits) * Number(x.grade), 0) / creditSum : null;
  const update = (id: number, patch: Partial<Row>) => setRows(rows.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const gradeOptions = [{ value: "-", label: "-" }, ...cuts.map((_, i) => ({ value: String(i + 1), label: `${i + 1}등급` }))];

  return (
    <div className="flex flex-col gap-group">
      <Segmented label="등급제" options={SYSTEM_OPTIONS} value={system} onChange={(s) => {
        setSystem(s);
        setRows(rows.map((x) => (Number(x.grade) > SYSTEMS[s].cuts.length ? { ...x, grade: "-" } : x)));
      }} />
      <Columns>
        <Section title="등급 계산">
          <div className="flex flex-wrap gap-inline">
            <Labeled label="석차" className="w-28"><AmountInput value={rank} onValue={setRank} unit="등" /></Labeled>
            <Labeled label="동석차 인원" className="w-28"><AmountInput value={ties} onValue={setTies} unit="명" /></Labeled>
            <Labeled label="수강자 수" className="w-28"><AmountInput value={students} onValue={setStudents} unit="명" /></Labeled>
          </div>
          {valid ? (
            <>
              <Headline label="등급" value={`${grade}등급`} sub={`석차 백분율 ${pct.toFixed(2)}%`} />
              <InfoList items={cuts.map((cut, i) => [`${i + 1}등급`, `상위 ${cut}% · ${num(Math.floor((n * cut) / 100))}등까지`] as const)} />
            </>
          ) : n > 0 && <p className="text-sm text-danger">석차가 1 ~ 수강자 수 밖이에요..</p>}
        </Section>
        <Section title="평균 등급" action={<Button size="sm" variant="ghost" onClick={() => setRows([...rows, { id: nextId++, name: "", credits: "", grade: "-" }])}>과목 추가</Button>}>
          <div className="flex flex-col gap-inline">
            {rows.map((x) => (
              <div key={x.id} className="flex items-center gap-inline">
                <Input aria-label="과목" placeholder="과목" className="h-8 min-w-0 flex-1" value={x.name} onChange={(e) => update(x.id, { name: e.target.value })} />
                <AmountInput aria-label="단위 수" unit="단위" className="w-14" value={x.credits} onValue={(v) => update(x.id, { credits: v })} />
                <Pick aria-label="등급" className="w-24 shrink-0" options={gradeOptions} value={x.grade} onChange={(v) => update(x.id, { grade: v })} />
                <RemoveButton label="빼기" onClick={() => setRows(rows.filter((y) => y.id !== x.id))} />
              </div>
            ))}
          </div>
          <Headline label={`평균 등급 · ${creditSum}단위`} value={average ? average.toFixed(2) : "-"} />
        </Section>
      </Columns>
    </div>
  );
}
