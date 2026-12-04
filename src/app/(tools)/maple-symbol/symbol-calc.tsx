/* eslint-disable @next/next/no-img-element -- 게임 자료 심볼 그림(도트) */
"use client";

import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { ProgressBar } from "@/components/progress";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatKo } from "@/lib/ko-number";
import { daysBetween, formatDay, localToday, thursdayOf } from "@/lib/maple/day";
import { isObject, localValue, useNow } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { Choice, TextNumber, toNumber } from "@/components/maple/inputs";
import { Block } from "./block";
import { finishDate, forceOf, MAX_LEVEL, needOf, overdueOf, planOf, REGIONS, statOf, symbolIcon, type SymbolKind } from "./symbols";
import { num } from "@/lib/format";

// 심볼 계산 — 지역마다 레벨·성장치를 넣으면 최대까지 걸리는 날·메소를 어림한다. 입력은 이 브라우저가 기억
// 지역마다 그림·성장 막대(없는 심볼은 흐리게, 최대는 MAX), 넓으면 한 줄 3개(사용자 11-02), 탈세가 있으면 '탈세 강화 순서'(메소 싼 순)

const KINDS: { kind: SymbolKind; label: string; force: string }[] = [
  { kind: "arcane", label: "아케인", force: "아케인포스" },
  { kind: "authentic", label: "어센틱", force: "어센틱포스" },
];

type Mine = { level: number; growth: string };
interface Saved {
  kind: SymbolKind;
  mine: Record<string, Mine>;
  target: Record<SymbolKind, number>;
  weekly: boolean;
  weeklyDone: boolean;
  doneToday: boolean;
  /** 일일 퀘스트 1회 추가 심볼(이벤트 스킬) */
  bonus: Record<SymbolKind, string>;
  /** 체크한 날·주 — 날이 바뀌면 '이미 했어요' 는 저절로 풀림 */
  doneOn?: number;
  weeklyOn?: number;
}

const DEFAULT: Saved = { kind: "arcane", mine: {}, target: { arcane: 20, authentic: 11 }, weekly: true, weeklyDone: false, doneToday: false, bonus: { arcane: "", authentic: "" } };
const stored = localValue<Partial<Saved>>("maple-symbol:input", {}, (v) => (isObject(v) ? (v as Partial<Saved>) : undefined));

function SymbolIcon({ name, dim, max, small }: { name: string; dim?: boolean; max?: boolean; small?: boolean }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center rounded-md border", small ? "size-8" : "size-12", dim && "opacity-40")}>
      <img src={symbolIcon(name)} alt="" className={cn("[image-rendering:pixelated]", small ? "max-h-6 max-w-6" : "max-h-10 max-w-10")} />
      {max && <span className="absolute inset-x-0 bottom-0 rounded-b-sm bg-primary text-center text-2xs leading-tight font-bold text-primary-foreground">MAX</span>}
    </span>
  );
}

export function SymbolCalc() {
  const now = useNow(60_000);
  const [s, setS] = useState<Saved>(DEFAULT);

  // 기억한 값으로 채운다
  useEffect(() => {
    const t = setTimeout(() => setS({ ...DEFAULT, ...stored.get() }));
    return () => clearTimeout(t);
  }, []);

  const update = (p: Partial<Saved>) =>
    setS((prev) => {
      const next = { ...prev, ...p };
      stored.set(next);
      return next;
    });
  const setMine = (name: string, p: Partial<Mine>) => update({ mine: { ...s.mine, [name]: { ...(s.mine[name] ?? { level: 0, growth: "" }), ...p } } });

  const max = MAX_LEVEL[s.kind];
  const target = s.target[s.kind];
  const today = now === null ? null : localToday(now);
  const week = today === null ? null : thursdayOf(today);
  const bonus = Math.floor(toNumber(s.bonus[s.kind]) ?? 0);
  const doneToday = s.doneToday && s.doneOn === today;
  const weeklyDone = s.weeklyDone && s.weeklyOn === week;

  const rows = REGIONS.filter((r) => r.kind === s.kind).map((r) => {
    const m = s.mine[r.name] ?? { level: 0, growth: "" };
    const growth = Math.floor(toNumber(m.growth) ?? 0);
    const plan = m.level > 0 && m.level < target ? planOf(r, m.level, growth, target) : null;
    const done = plan && today !== null ? finishDate(r, plan.symbols, today, { weekly: s.weekly, doneToday, weeklyDone, bonus }) : null;
    return { r, m, growth, plan, done, overdue: overdueOf(r, m.level, growth), to: m.level > 0 ? Math.max(m.level, target) : 0 };
  });
  // 탈세 강화 순서(사용자 11-02) — 올릴 수 있는 레벨을 한 칸씩 싼 것부터(한 심볼 안에선 윗레벨이 늘 비싸 이 순서가 곧 올리는 순서)
  const overdueSteps = rows.flatMap((x) => x.overdue.steps.map((st) => ({ r: x.r, ...st }))).sort((a, b) => a.meso - b.meso);
  const sum = (f: (x: (typeof rows)[number]) => number) => rows.reduce((a, x) => a + f(x), 0);
  const last = rows.reduce<number | null>((acc, x) => (x.done !== null && (acc === null || x.done > acc) ? x.done : acc), null);
  const until = (day: number) => (today !== null ? `${formatDay(day)} (${daysBetween(today, day)}일)` : "-");

  return (
    <div className="flex flex-col gap-section">
      <Block title="내 심볼">
        <Tabs value={s.kind} onValueChange={(v) => update({ kind: v as SymbolKind })}>
          <div className="flex flex-wrap items-center gap-inline border-b">
            <TabsList aria-label="심볼 종류">
              {KINDS.map((k) => (
                <TabsTrigger key={k.kind} value={k.kind} className="flex-none px-group">
                  {k.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <span className="ml-auto flex items-center gap-inline pb-tight text-sm">
              목표
              <Choice
                className="w-24"
                label="목표 레벨"
                value={target}
                options={Array.from({ length: max - 1 }, (_, i): [number, string] => [i + 2, `${i + 2}레벨`])}
                onChange={(v) => update({ target: { ...s.target, [s.kind]: v } })}
              />
            </span>
          </div>
        </Tabs>
        <ul className="grid grid-cols-1 gap-inline @md:grid-cols-2 @4xl:grid-cols-3">
          {rows.map(({ r, m, growth, plan, done, overdue: od }) => (
            <li key={r.name} className="flex min-w-0 items-start gap-inline rounded-md border p-inline">
              <SymbolIcon name={r.name} dim={m.level === 0} max={m.level >= max} />
              <div className="flex min-w-0 flex-1 flex-col gap-tight">
                <div className="flex flex-wrap items-center gap-inline">
                  <span className="min-w-24 flex-1 text-sm font-medium">{r.name}</span>
                  <Choice className="w-24" label={`${r.name} 레벨`} value={m.level} options={[[0, "없음"], ...Array.from({ length: max }, (_, i): [number, string] => [i + 1, `${i + 1}레벨`])]} onChange={(v) => setMine(r.name, { level: v })} />
                  <TextNumber className="w-28" aria-label={`${r.name} 성장치`} unit="개" value={m.growth} placeholder="0" disabled={m.level === 0 || m.level >= max} onValue={(g) => setMine(r.name, { growth: g })} />
                </div>
                {m.level > 0 && m.level < max && <ProgressBar value={Math.min(1, growth / needOf(r.kind, m.level))} label={`${r.name} 성장`} />}
                <p className="text-xs break-keep text-muted-foreground">
                  {m.level === 0 ? (
                    `일일 ${r.daily + bonus}개${r.weekly ? ` · ${r.weeklyName} 주 ${r.weekly}개` : ""}`
                  ) : !plan ? (
                    "목표 레벨이에요"
                  ) : plan.symbols === 0 ? (
                    `지금 바로 올릴 수 있어요 · ${formatKo(plan.meso)} 메소`
                  ) : (
                    <>
                      <span className="text-foreground tabular-nums">{num(plan.symbols)}개</span> 더 · {formatKo(plan.meso)} 메소
                      {done !== null && ` · ${until(done)}`}
                    </>
                  )}
                  {od.levels > 0 && (
                    <span className="block text-danger">
                      지금 {od.levels}레벨 올릴 수 있어요 · 탈세 <span className="tabular-nums">{formatKo(od.meso)}</span> 메소
                    </span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>

        {overdueSteps.length > 0 && (
          <div className="flex flex-col gap-inline">
            <h4 className="text-sm font-medium">탈세 강화 순서</h4>
            <ol className="grid grid-cols-1 gap-inline @md:grid-cols-2 @4xl:grid-cols-3">
              {overdueSteps.map((st, i) => (
                <li key={`${st.r.name}-${st.from}`} className="flex min-w-0 items-center gap-inline rounded-md border p-inline text-sm">
                  <span className="w-6 shrink-0 text-center text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                  <SymbolIcon name={st.r.name} small />
                  <span className="min-w-0 flex-1 truncate">{st.r.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {st.from} → {st.from + 1}
                  </span>
                  <span className="w-20 shrink-0 text-right tabular-nums" title={`${num(st.meso)} 메소`}>
                    {formatKo(st.meso)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-group gap-y-inline text-sm">
          <label className="flex items-center gap-inline">
            일일 추가 심볼
            <TextNumber className="w-24" aria-label="일일 퀘스트 추가 심볼" unit="개" value={s.bonus[s.kind]} placeholder="0" onValue={(v) => update({ bonus: { ...s.bonus, [s.kind]: v } })} />
          </label>
          <Check checked={doneToday} onChange={(v) => update({ doneToday: v, doneOn: today ?? undefined })}>
            오늘 일일 퀘스트는 이미 했어요
          </Check>
          {s.kind === "arcane" && (
            <>
              <Check checked={s.weekly} onChange={(v) => update({ weekly: v })}>
                주간 컨텐츠도 해요
              </Check>
              {s.weekly && (
                <Check checked={weeklyDone} onChange={(v) => update({ weeklyDone: v, weeklyOn: week ?? undefined })}>
                  이번 주 주간 컨텐츠는 이미 했어요
                </Check>
              )}
            </>
          )}
        </div>
      </Block>

      <Block title="합계">
        <dl className="flex flex-col text-sm">
          {(
            [
              ["강화 메소", formatKo(sum((x) => x.plan?.meso ?? 0))],
              ["탈세", formatKo(sum((x) => x.overdue.meso))],
              [KINDS.find((k) => k.kind === s.kind)!.force, `${num(sum((x) => forceOf(s.kind, x.m.level)))} → ${num(sum((x) => forceOf(s.kind, x.to)))}`],
              ["주스탯", `+${num(sum((x) => statOf(x.r, x.to) - statOf(x.r, x.m.level)))}`],
              ["모두 끝나는 날", last !== null ? until(last) : "-"],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-group border-b py-inline last:border-b-0">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className={cn("text-right tabular-nums", k === "탈세" && sum((x) => x.overdue.meso) > 0 && "text-danger")}>{v}</dd>
            </div>
          ))}
        </dl>
      </Block>
    </div>
  );
}
