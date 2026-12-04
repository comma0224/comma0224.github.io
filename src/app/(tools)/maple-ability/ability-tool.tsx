"use client";

import { useEffect, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { QuantileCurve } from "@/components/kit/quantile-curve";
import { SimpleTable } from "@/components/kit/simple-table";
import { Chip, ChipRow } from "@/components/maple/chip";
import { SectionTabs } from "@/components/maple/section-tabs";
import { Section } from "@/components/section";
import { EmptyState, Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { num } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import { isObject, localValue } from "@/lib/local-value";
import { type AbilityOption, COST, type Grade, GRADE_NAMES, type Method, METHOD_NAMES, OPTION_BY_ID, OPTIONS, optionName, thresholds, type ValueGoal } from "./ability";
import { type Combo, COMBO_GRADE_NAMES, type ComboGrade, comboMethod, comboTargets } from "./combos";
import { bestPlan, FAME_PER_MEDAL, type Plan, type PlanStep, type StageValue, type Stages, stagePlans } from "./plan";
import { ComboTable, ExpectTable } from "./tables";

interface Line {
  option: string;
  grade: Grade | null;
  value: number | null;
}
interface Goal {
  option: string;
  min: number | null;
}
interface Saved {
  method: Method;
  current: Line[];
  goals: Goal[];
  halfFame: boolean;
  medal: string;
  abyss: string;
}

const EMPTY: Line = { option: "", grade: null, value: null };
// 재보상 레레레(고급 재설정은 세 줄 모두 레전드리 목표)
const DEFAULT: Saved = {
  method: "advanced",
  current: [EMPTY, { option: "boss", grade: 2, value: 16 }, EMPTY],
  goals: [
    { option: "cooldown", min: 15 },
    { option: "boss", min: 15 },
    { option: "abnormal", min: 9 },
  ],
  halfFame: false,
  medal: "",
  abyss: "",
};
const okOption = (id: unknown) => id === "" || (typeof id === "string" && OPTION_BY_ID.has(id));
const store = localValue<Saved>("maple-ability:input", DEFAULT, (v) => {
  if (!isObject(v) || !Array.isArray(v.current) || v.current.length !== 3 || !Array.isArray(v.goals)) return undefined;
  const s = { ...DEFAULT, ...(v as Partial<Saved>) };
  return s.current.every((l) => okOption(l?.option)) && s.goals.every((g) => g?.option && okOption(g.option)) ? s : undefined;
});

/** 고급 재설정의 목표 수치 — 레전드리 수치만(레전드리가 없는 옵션은 그대로) */
const legendaryMin = (g: Goal): Goal => {
  const o = OPTION_BY_ID.get(g.option);
  if (!o?.values[2]) return g;
  const legend = thresholds(o).filter((t) => t.grade === 2).map((t) => t.value);
  return g.min !== null && legend.includes(g.min) ? g : { ...g, min: legend[0] };
};

const count = (n: number) => `${num(Math.round(n))}번`;
const money = (n: number) => `${formatKo(n)} 메소`;
const lineList = (ls: number[]) => `${ls.map((l) => l + 1).join("·")}번째 줄`;
const shortName = (o: AbilityOption) => o.short ?? optionName(o);

/** 목표 버튼 이름 — 줄임말, 없으면 문장에서 수치 자리를 뺀 이름 */
function goalLabel(o: AbilityOption) {
  if (o.short) return o.short;
  if (o.sub) return o.id.replace(/^(str|dex|int|luk)(str|dex|int|luk)$/, (_, a: string, b: string) => `${a.toUpperCase()}·${b.toUpperCase()}`);
  return optionName(o).replace(/ N(%?)/g, (_, p: string) => (p ? " %" : "")).replace(/ 증가/g, "");
}

/** 수치 표기 — '20%', '10레벨'(+ 뒤에 붙일 말) */
function valueLabel(o: AbilityOption, v: number, more: boolean) {
  if (o.lower) return `${v}레벨${more ? " 이하" : ""}`;
  return `${v}${o.name.split("{v}")[1]?.startsWith("%") ? "%" : ""}${more ? " 이상" : ""}`;
}

/** 지금 줄에서 고를 수 있는 수치 — 첫 줄은 늘 레전드리 */
const currentValues = (o: AbilityOption, line: number) => thresholds(o).filter((t) => line > 0 || t.grade === 2);

/** 할 일 문장 */
function actionText(step: PlanStep, advanced: boolean) {
  const { lock, abyss } = step.action;
  if (abyss) return "심서큘 사용 (수치만 다시)";
  const roll = [0, 1, 2].filter((k) => !lock.includes(k));
  const base = lock.length ? `${lineList(lock)} 잠그고 ${lineList(roll)} 재설정` : "세 줄 모두 재설정";
  return advanced && step.config.length ? `${base} · 더 좋아질 때만 적용` : base;
}
const configText = (step: PlanStep) => (step.config.length ? step.config.map((c) => `${c.line + 1}번째 줄 ${shortName(c.option)}${c.done ? "" : "(수치 미달)"}`).join(", ") : "목표 없음");

type Detail = "steps" | "stages" | "combos" | "expect";
const DETAILS: { key: Detail; label: string }[] = [
  { key: "steps", label: "상태별 할 일" },
  { key: "stages", label: "단계별 기대값" },
  { key: "combos", label: "많이 쓰는 조합" },
  { key: "expect", label: "옵션별 기대값" },
];
const NONE = "-";

/** 메이플 어빌리티 — 목표까지 기대 명성치·메소와 지금 할 일 */
export function AbilityTool() {
  const s = store.use();
  const update = (next: Partial<Saved>) => store.set({ ...s, ...next });
  const { method, current, goals, halfFame } = s;
  const [detail, setDetail] = useState<Detail>("steps");
  const [tableMethod, setTableMethod] = useState<Method>("advanced");
  const [tableGoal, setTableGoal] = useState<ValueGoal>("any");
  const [result, setResult] = useState<{ key: string; plan: Plan | null; stages: Stages | null } | null>(null);

  const advanced = method === "advanced";
  const medalPrice = advanced ? (toAmount(s.medal) ?? 0) : 0;
  const abyssPrice = advanced ? (toAmount(s.abyss) ?? 0) : 0;
  const request = {
    method,
    targets: goals.map((g) => ({ id: g.option, min: g.min })),
    current: current.map((l) => ({ id: l.option, grade: l.grade, value: l.value })),
    fameRate: halfFame ? 0.5 : 1,
    medal: medalPrice > 0 ? medalPrice : null,
    abyss: abyssPrice > 0 ? abyssPrice : null,
  };
  const key = JSON.stringify(request);
  const hasTargets = goals.length > 0;
  const plan = result?.key === key ? result.plan : undefined;
  const stages = result?.key === key ? result.stages : null;
  const readyPlan = hasTargets && plan && plan.now ? plan : null;

  // 계산은 0.2초쯤 — 입력이 멈추면 한 번(정적 사이트라 Worker 대신 그리는 중 표시 뒤에 셈)
  useEffect(() => {
    if (!hasTargets) return;
    const id = setTimeout(() => {
      const r = JSON.parse(key) as typeof request;
      const input = { method: r.method, targets: r.targets.map((t) => ({ option: OPTION_BY_ID.get(t.id)!, min: t.min })), fameRate: r.fameRate, medal: r.medal, abyss: r.abyss };
      const p = bestPlan({ ...input, sim: true, current: r.current.map((c) => ({ option: OPTION_BY_ID.get(c.id) ?? null, grade: c.grade, value: c.value })) });
      setResult({ key, plan: p, stages: p ? stagePlans(input) : null });
    }, 200);
    return () => clearTimeout(id);
  }, [key, hasTargets]);

  const setLine = (i: number, patch: Partial<Line>) => update({ current: current.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
  const setGoal = (i: number, patch: Partial<Goal>) => update({ goals: goals.map((g, j) => (j === i ? { ...g, ...patch } : g)) });
  const toggleGoal = (id: string) => {
    if (goals.some((g) => g.option === id)) return update({ goals: goals.filter((g) => g.option !== id) });
    if (goals.length >= 3) return;
    const next = { option: id, min: null };
    update({ goals: [...goals, advanced ? legendaryMin(next) : next] });
  };
  const changeMethod = (m: Method) => update({ method: m, goals: m === "advanced" ? goals.map(legendaryMin) : goals });
  const pickCombo = (c: Combo, grade: ComboGrade) => {
    update({ method: comboMethod(grade), goals: comboTargets(c, grade).map((t) => ({ option: t.option.id, min: t.min })) });
    toast(`${c.name} ${COMBO_GRADE_NAMES[grade]} 목표를 적용했어요`);
  };
  const others = <T extends { option: string }>(list: T[], i: number) => new Set(list.filter((_, j) => j !== i).map((x) => x.option).filter(Boolean));

  return (
    <>
      <Columns>
        <Section title="조건">
          <ChipRow label="재설정 방법">
            {(["advanced", "normal"] as Method[]).map((m) => <Chip key={m} on={method === m} onClick={() => changeMethod(m)}>{METHOD_NAMES[m]}</Chip>)}
          </ChipRow>

          <div className="flex flex-col gap-inline border-t pt-group">
            <h3 className="text-sm font-medium">지금 어빌리티</h3>
            {current.map((line, i) => {
              const o = line.option ? OPTION_BY_ID.get(line.option) : undefined;
              const taken = others(current, i);
              const values = o ? currentValues(o, i) : [];
              return (
                <div key={i} className="flex flex-wrap items-center gap-inline">
                  <span className="w-16 text-sm text-muted-foreground">{i + 1}번째 줄</span>
                  <Pick
                    aria-label={`${i + 1}번째 줄 지금 옵션`}
                    className="min-w-0 flex-1 basis-48"
                    value={line.option || NONE}
                    options={[{ value: NONE, label: "목표 아닌 옵션" }, ...OPTIONS.filter((x) => !taken.has(x.id) && (i > 0 || x.values[2])).map((x) => ({ value: x.id, label: optionName(x) }))]}
                    onChange={(v) => {
                      const next = v === NONE ? undefined : OPTION_BY_ID.get(v);
                      const top = next ? currentValues(next, i).at(-1) : undefined;
                      setLine(i, { option: next?.id ?? "", grade: top?.grade ?? null, value: top?.value ?? null });
                    }}
                  />
                  {o && (
                    <Pick
                      aria-label={`${i + 1}번째 줄 지금 수치`}
                      className="w-40"
                      value={`${line.grade}-${line.value}`}
                      options={values.map((t) => ({ value: `${t.grade}-${t.value}`, label: `${valueLabel(o, t.value, false)} · ${GRADE_NAMES[t.grade]}` }))}
                      onChange={(v) => {
                        const [g, val] = v.split("-").map(Number);
                        setLine(i, { grade: g as Grade, value: val });
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-inline border-t pt-group">
            <h3 className="text-sm font-medium">목표 <span className="text-xs font-normal text-muted-foreground">3개까지</span></h3>
            {[OPTIONS.filter((x) => x.useful), OPTIONS.filter((x) => !x.useful)].map((list, li) => (
              <ChipRow key={li} label={li === 0 ? "자주 쓰는 옵션" : "그 밖 옵션"}>
                {list.map((x) => {
                  const on = goals.some((g) => g.option === x.id);
                  return <Chip key={x.id} on={on} title={optionName(x)} disabled={!on && goals.length >= 3} onClick={() => toggleGoal(x.id)}>{goalLabel(x)}</Chip>;
                })}
              </ChipRow>
            ))}
            {goals.map((goal, i) => {
              const o = OPTION_BY_ID.get(goal.option)!;
              // 고급 재설정은 레전드리 수치만 목표로
              const legendOnly = advanced && !!o.values[2];
              const mins = thresholds(o).filter((t) => !legendOnly || t.grade === 2);
              return (
                <div key={goal.option} className="flex flex-wrap items-center gap-inline">
                  <span className="w-16 text-sm text-muted-foreground">목표 {i + 1}</span>
                  <span className="min-w-0 flex-1 basis-32 text-sm font-medium">{goalLabel(o)}</span>
                  {mins.length > 1 && (
                    <Pick
                      aria-label={`목표 ${i + 1} 최소 수치`}
                      className="w-40"
                      value={goal.min === null ? NONE : String(goal.min)}
                      options={[...(legendOnly ? [] : [{ value: NONE, label: "아무 수치" }]), ...mins.map((m) => ({ value: String(m.value), label: `${valueLabel(o, m.value, true)} · ${GRADE_NAMES[m.grade]}` }))]}
                      onChange={(v) => setGoal(i, { min: v === NONE ? null : Number(v) })}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-inline border-t pt-group">
            <ChipRow label="이벤트">
              <Chip on={halfFame} onClick={() => update({ halfFame: !halfFame })}>명성치 반값</Chip>
            </ChipRow>
            {advanced && (
              <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
                <Labeled label="명예의 훈장 1개 (명성치 5,000)">
                  <AmountInput aria-label="명예의 훈장 가격" unit="메소" value={s.medal} onValue={(v) => update({ medal: v })} placeholder="비우면 명성치로" className="w-44" />
                </Labeled>
                <Labeled label="심연의 서큘레이터 1개">
                  <AmountInput aria-label="심서큘 가격" unit="메소" value={s.abyss} onValue={(v) => update({ abyss: v })} placeholder="비우면 안 씀" className="w-44" />
                </Labeled>
              </div>
            )}
          </div>
        </Section>

        <Section title="결과">
          {!hasTargets ? (
            <EmptyState title="목표 옵션을 골라 주세요" />
          ) : plan === undefined ? (
            <div className="flex justify-center py-section"><Spinner /></div>
          ) : plan === null ? (
            <EmptyState title={method === "normal" ? "일반 재설정은 두·세 번째 줄에 레전드리가 안 나와서 이 목표를 갖출 수 없어요.." : "이 목표는 갖출 수 없어요.."} />
          ) : !plan.now ? (
            <EmptyState title="이미 목표를 모두 갖췄어요" />
          ) : (
            <PlanResult plan={plan} method={method} medal={request.medal} fameRate={request.fameRate} />
          )}
        </Section>
      </Columns>

      <SectionTabs title="자세히 보기" tabs={DETAILS} value={detail} onChange={setDetail}>
        {detail === "steps" ? (
          readyPlan ? <StepTable plan={readyPlan} method={method} /> : <EmptyState />
        ) : detail === "stages" ? (
          readyPlan && stages ? <StageRows stages={stages} unitText={unitTextOf(readyPlan)} /> : <EmptyState />
        ) : detail === "combos" ? (
          <ComboTable halfFame={halfFame} onPick={pickCombo} />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-tight">
              {(["advanced", "normal"] as Method[]).map((m) => <Chip key={m} on={tableMethod === m} onClick={() => setTableMethod(m)}>{METHOD_NAMES[m]}</Chip>)}
              <span className="mx-tight h-4 border-l" aria-hidden />
              <Chip on={tableGoal === "any"} onClick={() => setTableGoal("any")}>아무 수치</Chip>
              <Chip on={tableGoal === "max"} onClick={() => setTableGoal("max")}>최대치</Chip>
            </div>
            <p className="text-xs text-muted-foreground">
              평균 명성치{tableMethod === "advanced" && "(아래 평균 메소)"}
              {halfFame && " · 반값 이벤트"}
            </p>
            <ExpectTable method={tableMethod} goal={tableGoal} halfFame={halfFame} />
          </>
        )}
      </SectionTabs>
    </>
  );
}

const unitTextOf = (plan: Plan) => (n: number) => (plan.unit === "meso" ? money(n) : formatKo(n));
const mono = (text: string) => <span className="font-mono whitespace-nowrap tabular-nums">{text}</span>;

function PlanResult({ plan, method, medal, fameRate }: { plan: Plan; method: Method; medal: number | null; fameRate: number }) {
  const advanced = method === "advanced";
  const now = plan.now!;
  return (
    <>
      <Headline
        label="끝날 때까지 기대값 (평균)"
        value={`${formatKo(plan.fame)} 명성치${plan.meso > 0 ? ` + ${money(plan.meso)}` : ""}`}
        sub={`평균 재설정 ${count(plan.tries)}${plan.abyss > 0.005 ? ` · 심서큘 ${plan.abyss.toFixed(1)}개` : ""}${plan.unit === "meso" ? ` · 훈장 환산 총 ${money(plan.total)}` : ""}`}
      />
      {plan.dist.length > 0 && (
        <QuantileCurve quantiles={plan.dist} mean={plan.total} text={(v) => (plan.unit === "meso" ? money(v) : `${formatKo(v)} 명성치`)} label={plan.unit === "meso" ? "확률별 비용 (훈장 환산)" : "확률별 명성치"} />
      )}
      <InfoList
        items={[
          ["지금 할 일", <span key="now" className="font-semibold text-primary-text">{actionText(now, advanced)}</span>],
          ["지금 상태", configText(now)],
          ["평균 명성치", formatKo(plan.fame)],
          ...(advanced ? ([["평균 재설정 메소", money(plan.meso)]] as const) : []),
          ...(medal ? ([["명성치 메소 환산", `${money((plan.fame * medal) / FAME_PER_MEDAL)} (훈장 ${(plan.fame / FAME_PER_MEDAL).toFixed(1)}개)`]] as const) : []),
          ["1회 명성치 (잠금 0·1·2)", [0, 1, 2].map((l) => formatKo(COST[method][l].fame * fameRate)).join(" · ")],
        ]}
      />
    </>
  );
}

/** 상태별 할 일 — 같은 상태 모양(줄·달성 여부·할 일)끼리 묶음 */
function StepTable({ plan, method }: { plan: Plan; method: Method }) {
  const unitText = unitTextOf(plan);
  const groups = new Map<string, { config: string; action: string; min: number; max: number }>();
  for (const st of plan.steps) {
    const action = actionText(st, method === "advanced");
    const config = st.config.length ? st.config.map((c) => `${c.line + 1}번째 줄${c.done ? "" : " 수치 미달"}`).join(", ") : "목표 없음";
    const g = groups.get(`${config}|${action}`) ?? { config, action, min: Infinity, max: 0 };
    g.min = Math.min(g.min, st.value);
    g.max = Math.max(g.max, st.value);
    groups.set(`${config}|${action}`, g);
  }
  return (
    <div className="max-h-96 overflow-auto">
      <SimpleTable
        head={["목표가 있는 줄", "할 일", "남은 평균"]}
        rows={[...groups.values()].map((g) => [g.config, g.action, mono(Math.round(g.min) === Math.round(g.max) ? unitText(g.min) : `${formatKo(g.min)} ~ ${unitText(g.max)}`)])}
      />
    </div>
  );
}

/** 단계별 기대값 — 처음부터 · 2·3번째 줄에 하나 있을 때 · 첫 줄만 남았을 때(이미 나온 줄은 끝까지 잠금) */
function StageRows({ stages, unitText }: { stages: Stages; unitText: (n: number) => string }) {
  const rows: { label: string; s: StageValue | null; p: Plan | null | undefined }[] = [
    { label: "처음부터", s: null, p: stages.start },
    ...stages.one.map((st) => ({ label: `2·3번째 줄에 ${shortName(st.option)}`, s: st, p: st.kept })),
    ...stages.last.map((st) => ({ label: `첫 줄 ${shortName(st.option)}만 남음`, s: st, p: st.kept })),
  ];
  const hasMeso = rows.some((r) => (r.p?.meso ?? 0) > 0);
  const cheaper = (st: StageValue | null) => !!st?.kept && st.free !== null && st.free < st.kept.total * (1 - 1e-6);
  return (
    <SimpleTable
      head={["상태", "남은 명성치", ...(hasMeso ? ["남은 메소"] : []), "평균 재설정"]}
      rows={rows.map((r) => [
        r.label,
        r.p ? (
          <span key="f" className="font-mono whitespace-nowrap tabular-nums" title={cheaper(r.s) ? `풀고 다시 하면 ${unitText(r.s!.free!)}` : undefined}>
            {formatKo(r.p.fame)}
            {cheaper(r.s) && <span className="text-warning">*</span>}
          </span>
        ) : "-",
        ...(hasMeso ? [r.p ? mono(formatKo(r.p.meso)) : "-"] : []),
        r.p ? mono(count(r.p.tries)) : "-",
      ])}
    />
  );
}
