"use client";

import { useEffect, useMemo, useState } from "react";
import { Chip } from "@/components/maple/chip";
import { SimpleTable } from "@/components/kit/simple-table";
import { Spinner } from "@/components/status";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import { cn } from "@/lib/utils";
import { type AbilityOption, COST, firstRate, type Grade, LOCKS, type LockMode, lowerRate, type Method, OPTION_BY_ID, optionRate, TABLE_OPTIONS, type ValueGoal } from "./ability";
import { type Combo, COMBO_GRADE_NAMES, type ComboGrade, COMBOS, comboStages } from "./combos";
import type { StageValue, Stages } from "./plan";

// 옵션별 기대값 표 — 인벤 '어빌리티 유효옵 기대값 정리' 표 모양(등급별 확률 | 2·3번째 줄 묶음 | 첫 줄)

interface Group {
  title: string;
  /** 2·3번째 줄 목표 등급, null = 첫 줄 */
  grades: Grade[] | null;
  modes: { mode: LockMode; label: string }[];
  tint: string;
}
const LOWER_MODES: Group["modes"] = [
  { mode: "none", label: "고정 X" },
  { mode: "first", label: "첫 줄 고정" },
  { mode: "lower", label: "한 줄 고정 (첫 줄 X)" },
  { mode: "two", label: "두 줄 고정" },
];
const FIRST_MODES: Group["modes"] = [
  { mode: "none", label: "고정 X" },
  { mode: "lower", label: "한 줄 고정" },
  { mode: "two", label: "두 줄 고정" },
];
const GROUPS: Record<Method, Group[]> = {
  normal: [
    { title: "2·3번째 줄 유니크", grades: [1], modes: LOWER_MODES, tint: "bg-warning-soft" },
    { title: "첫 줄 레전드리", grades: null, modes: FIRST_MODES, tint: "bg-tint-soft" },
  ],
  advanced: [
    { title: "2·3번째 줄 레전드리", grades: [2], modes: LOWER_MODES, tint: "bg-primary-soft" },
    { title: "첫 줄 레전드리", grades: null, modes: FIRST_MODES, tint: "bg-tint-soft" },
  ],
};

const pct = (p: number) => (p ? `${(p * 100).toFixed(2)}%` : "-");
const edge = "border-l";
const th = "px-inline py-tight font-normal whitespace-nowrap";
const td = "px-inline py-tight text-right font-mono tabular-nums whitespace-nowrap";

export function ExpectTable({ method, goal, halfFame }: { method: Method; goal: ValueGoal; halfFame: boolean }) {
  const groups = GROUPS[method];
  // 옵션 × 묶음 × 잠금 방식 → 1회 확률
  const rates = useMemo(() => TABLE_OPTIONS.map((o) => groups.map((gr) => gr.modes.map(({ mode }) => (gr.grades ? lowerRate(method, mode, o, gr.grades, goal) : firstRate(o, goal))))), [method, goal, groups]);

  const cell = (rate: number, mode: LockMode) => {
    if (!rate) return "-";
    const cost = COST[method][LOCKS[mode]];
    const fame = (cost.fame * (halfFame ? 0.5 : 1)) / rate;
    return (
      <span className="flex flex-col" title={`1회 ${pct(rate)} · 평균 ${num(Math.round(1 / rate))}번`}>
        <span>{num(Math.round(fame))}</span>
        {cost.meso > 0 && <span className="text-xs text-muted-foreground">{formatKo(cost.meso / rate)}</span>}
      </span>
    );
  };
  const name = (o: AbilityOption) => (o.tableName ?? o.name).replace("{v}", "N");

  return (
    <div className="max-h-[32rem] overflow-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-background text-muted-foreground">
          <tr>
            <th scope="col" rowSpan={2} className={cn(th, "sticky left-0 bg-background text-left")}>옵션</th>
            <th scope="colgroup" colSpan={3} className={cn(th, edge)}>옵션 등급별 확률</th>
            {groups.map((gr) => (
              <th key={gr.title} scope="colgroup" colSpan={gr.modes.length} className={cn(th, edge, gr.tint)}>{gr.title}</th>
            ))}
          </tr>
          <tr className="border-b">
            {["에픽", "유니크", "레전드리"].map((g, i) => <th key={g} scope="col" className={cn(th, "text-right", i === 0 && edge)}>{g}</th>)}
            {groups.map((gr) => gr.modes.map((m, i) => <th key={`${gr.title}-${m.mode}`} scope="col" className={cn(th, "text-right", gr.tint, i === 0 && edge)}>{m.label}</th>))}
          </tr>
        </thead>
        <tbody>
          {TABLE_OPTIONS.map((o, oi) => (
            <tr key={o.id} className="border-b last:border-0">
              <th scope="row" className="sticky left-0 min-w-40 bg-background px-inline py-tight text-left font-medium">{name(o)}</th>
              {([0, 1, 2] as Grade[]).map((g) => <td key={g} className={cn(td, g === 0 && edge)}>{pct(optionRate(o, g))}</td>)}
              {groups.map((gr, gi) => gr.modes.map((m, mi) => <td key={`${gi}-${m.mode}`} className={cn(td, gr.tint, mi === 0 && edge)}>{cell(rates[oi][gi][mi], m.mode)}</td>))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 많이 쓰는 조합 기대값 표 — 처음부터 · 2·3번째 줄에 하나 · 첫 줄만 남음
// 레레레 계산이 1초쯤 걸려 이 표를 열 때만, 한 번 셈한 것은 화면을 닫을 때까지 둔다(정적 사이트라 모듈 Worker 를 못 써서 — 그리는 중 표시를 먼저 띄우고 계산)
const comboCache = new Map<ComboGrade, Stages[]>();
const short = (id: string) => OPTION_BY_ID.get(id)?.short ?? id;
const fameText = (n: number, rate: number) => formatKo(n * rate);

/** 그 줄을 지킬 때 값 — 풀고 다시 하는 게 싸면 * */
function StageCell({ s, rate, label }: { s: StageValue; rate: number; label: string }) {
  if (!s.kept) return null;
  const cheaper = s.free !== null && s.free < s.kept.total * (1 - 1e-6);
  return (
    <span className="whitespace-nowrap" title={`평균 재설정 ${num(Math.round(s.kept.tries))}번${cheaper ? ` · 풀고 다시 하면 ${fameText(s.free!, rate)}` : ""}`}>
      <span className="text-muted-foreground">{label}</span> {fameText(s.kept.fame, rate)}
      {cheaper && <span className="text-warning">*</span>}
      {s.kept.meso > 0 && <span className="block text-xs text-muted-foreground">{formatKo(s.kept.meso)} 메소</span>}
    </span>
  );
}

export function ComboTable({ halfFame, onPick }: { halfFame: boolean; onPick: (c: Combo, grade: ComboGrade) => void }) {
  const [grade, setGrade] = useState<ComboGrade>("luu");
  const [, setTick] = useState(0);
  const stages = comboCache.get(grade);
  const rate = halfFame ? 0.5 : 1;

  useEffect(() => {
    if (comboCache.has(grade)) return;
    // 그리는 중 표시가 먼저 칠해지게 한 박자 쉬고 셈
    const id = setTimeout(() => {
      comboCache.set(grade, comboStages(grade));
      setTick((t) => t + 1);
    }, 30);
    return () => clearTimeout(id);
  }, [grade]);

  const rows = stages ? COMBOS.map((combo, i) => ({ combo, stages: stages[i] })) : null;
  // 레유유는 첫 글자 옵션이 첫 줄(레전드리) — 2·3번째 줄에는 나머지 둘, 첫 줄만 남은 경우는 그 옵션
  const lowerOf = (r: { combo: Combo; stages: Stages }) => r.stages.one.filter((s) => grade === "lll" || s.option.id !== r.combo.options[0]);
  const lastOf = (r: { combo: Combo; stages: Stages }) => r.stages.last.filter((s) => grade === "lll" || s.option.id === r.combo.options[0]);

  return (
    <div className="flex flex-col gap-inline">
      <div className="flex flex-wrap gap-tight">
        {(["luu", "lll"] as ComboGrade[]).map((g) => <Chip key={g} on={grade === g} onClick={() => setGrade(g)}>{COMBO_GRADE_NAMES[g]}</Chip>)}
      </div>
      <p className="text-xs text-muted-foreground">
        평균 명성치(고급은 아래 메소){halfFame && " · 반값 이벤트"} · {grade === "luu" ? "레유유는 일반 재설정, 첫 글자 옵션이 첫 줄" : "레레레는 고급 재설정"}
      </p>
      {!rows ? (
        <div className="flex justify-center py-section"><Spinner /></div>
      ) : (
        <SimpleTable
          head={["조합", "처음부터", "2·3번째 줄에 하나", "첫 줄만 남음", ""]}
          rows={rows.map((r) => [
            <span key="n" className="flex flex-col">
              <span className="font-medium">{r.combo.name}</span>
              <span className="text-xs whitespace-nowrap text-muted-foreground">{r.combo.options.map(short).join("·")}</span>
              {r.combo.note && <span className="text-xs text-muted-foreground">{r.combo.note}</span>}
            </span>,
            r.stages.start ? (
              <span key="s" className="flex flex-col font-mono tabular-nums whitespace-nowrap" title={`평균 재설정 ${num(Math.round(r.stages.start.tries))}번`}>
                <span>{fameText(r.stages.start.fame, rate)}</span>
                {r.stages.start.meso > 0 && <span className="text-xs text-muted-foreground">{formatKo(r.stages.start.meso)} 메소</span>}
              </span>
            ) : "-",
            <span key="o" className="flex flex-col font-mono tabular-nums">{lowerOf(r).map((s) => <StageCell key={s.option.id} s={s} rate={rate} label={short(s.option.id)} />)}</span>,
            <span key="l" className="flex flex-col font-mono tabular-nums">{lastOf(r).map((s) => <StageCell key={s.option.id} s={s} rate={rate} label={short(s.option.id)} />)}</span>,
            <Button key="p" size="sm" variant="ghost" onClick={() => onPick(r.combo, grade)}>적용</Button>,
          ])}
        />
      )}
    </div>
  );
}
