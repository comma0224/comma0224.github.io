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
import { GearPicker } from "@/components/maple/gear-picker";
import { SectionTabs } from "@/components/maple/section-tabs";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { Switch } from "@/components/ui/switch";
import { dec, num } from "@/lib/format";
import { formatKo, fullKo, shortKo } from "@/lib/ko-number";
import { isObject, localValue } from "@/lib/local-value";
import type { GearPart } from "@/lib/maple/gear";
import { canProtect, exactExpect, maxStar, type Options, restoreItems, restoreMeso, restoreStar, runOnce, type SimSummary, stepOf, summarize } from "./starforce";

const LEVELS = [130, 140, 150, 160, 200, 250];
const MVP = [
  { value: 0, label: "없음" },
  { value: 0.03, label: "실버" },
  { value: 0.05, label: "골드" },
  { value: 0.1, label: "다이아 이상" },
];

interface Saved {
  level: number;
  part: GearPart;
  item: number | null;
  from: number;
  to: number;
  mvp: number;
  pcRoom: boolean;
  discount30: boolean;
  destroyDown: boolean;
  event51015: boolean;
  onePlus: boolean;
  optimize: boolean;
  protectStars: number[];
  hereStars: number[];
  itemPrice: string;
}
const DEFAULT: Saved = { level: 200, part: "무기", item: null, from: 17, to: 22, mvp: 0, pcRoom: false, discount30: false, destroyDown: false, event51015: false, onePlus: false, optimize: true, protectStars: [], hereStars: [], itemPrice: "" };
const store = localValue<Saved>("maple-starforce:input", DEFAULT, (v) => (isObject(v) && typeof v.level === "number" && typeof v.from === "number" ? { ...DEFAULT, ...(v as Partial<Saved>) } : undefined));

const pct = (p: number) => `${(p * 100).toFixed(p * 100 < 10 ? 2 : 1)}%`;
const meso = (n: number) => `${formatKo(n)} 메소`;
const count2 = (n: number) => dec(n, 2, 2);
const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
const toggle = (xs: number[], x: number) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

// 평균은 옵션이 바뀌면 이 출발 성들 → 모든 목표를 한 번에 수식으로(20ms 쯤) — 지금·목표를 바꾸면 바로 보임. 분포(운 10%·중앙값)는 고른 구간만 모의 강화
const PRE_FROM = [0, 12, ...range(17, 30)];
type Exact = ReturnType<typeof exactExpect>;
// 지금·목표만 뺀 옵션(key)이 같으면 표를 다시 만들지 않음 — 마지막 한 벌만 기억
let table: { key: string; base: Options; m: Map<string, Exact> } | null = null;
function exactOf(baseKey: string, max: number, f: number, t: number): Exact {
  if (table?.key !== baseKey) {
    const base: Options = JSON.parse(baseKey);
    const m = new Map<string, Exact>();
    for (const s of PRE_FROM) for (let e = s + 1; e <= max; e++) m.set(`${s}-${e}`, exactExpect({ ...base, from: s, to: e }));
    table = { key: baseKey, base, m };
  }
  return table.m.get(`${f}-${t}`) ?? exactExpect({ ...table.base, from: f, to: t });
}

// 모의 강화 — 1만 번 또는 4초까지. 정적 사이트라 모듈 Worker 를 못 써서 화면에서 30ms 씩 나눠 돌린다(보통 0.1초 안, 30성까지 같은 긴 구간만 4초)
const TRIALS = 10_000;
const TIME_LIMIT = 4000;
const SLICE = 30;
function simulate(options: Options, done: (s: SimSummary) => void): () => void {
  const { policy } = exactExpect(options);
  const steps = Array.from({ length: 30 }, (_, star) => stepOf(options, star, policy.protect[star]));
  const costs: number[] = [];
  const destroys: number[] = [];
  const tries: number[] = [];
  let capped = 0;
  let timer = 0;
  const start = performance.now();
  const run = () => {
    const sliceEnd = performance.now() + SLICE;
    while (costs.length < TRIALS && performance.now() < sliceEnd) {
      const [cost, d, t, cap] = runOnce(options, steps, policy, Math.random);
      if (cap) capped++;
      costs.push(cost);
      destroys.push(d);
      tries.push(t);
    }
    if (costs.length < TRIALS && performance.now() - start < TIME_LIMIT) timer = window.setTimeout(run);
    else done(summarize(costs, destroys, tries, capped));
  };
  timer = window.setTimeout(run, 250);
  return () => clearTimeout(timer);
}

/** 메이플 스타포스 — 지금 성 → 목표 성 기대 비용·파괴 수 */
export function StarforceTool() {
  const s = store.use();
  const update = (next: Partial<Saved>) => store.set({ ...s, ...next });
  const [tab, setTab] = useState<"sum" | "step">("sum");
  const [result, setResult] = useState<{ key: string; summary: SimSummary } | null>(null);

  const max = maxStar(s.level);
  const b = Math.min(s.to, max);
  const a = Math.max(0, Math.min(s.from, b - 1));
  const options: Options = {
    level: s.level, from: a, to: b, mvp: s.mvp, pcRoom: s.pcRoom, discount30: s.discount30, destroyDown: s.destroyDown, event51015: s.event51015, onePlus: s.onePlus,
    optimize: s.optimize, protectStars: s.optimize ? [] : s.protectStars, hereStars: s.optimize ? [] : s.hereStars,
    itemPrice: (toAmount(s.itemPrice) ?? 0) * 1e8,
  };
  const key = JSON.stringify(options);
  const summary = result?.key === key ? result.summary : null;
  const baseKey = JSON.stringify({ ...options, from: 0, to: 0 });
  const exact = exactOf(baseKey, max, a, b);
  // 0성부터 12·17~최대 성까지 — 장비·할인을 바꾸면 미리 만든 표에서 바로
  const fromZeroRows = [12, ...range(17, max + 1)].filter((t) => t <= max).map((t) => ({ to: t, ...exactOf(baseKey, max, 0, t).expect }));

  useEffect(() => {
    return simulate(JSON.parse(key), (summary) => setResult({ key, summary }));
  }, [key]);

  // 자동이면 계산 결과를, 직접이면 고른 성을 칩에 보여 줌
  const shownProtect = (st: number) => (s.optimize ? !!exact.policy.protect[st] : s.protectStars.includes(st));
  const shownHere = (st: number) => (s.optimize ? !!exact.policy.restoreHere[st] : s.hereStars.includes(st));
  // 칩을 누르면 직접 고르기로 — 자동이 고른 것에서 시작
  const pickStar = (kind: "protect" | "here", st: number) => {
    let p = s.optimize ? range(0, 30).filter(shownProtect) : s.protectStars;
    let h = s.optimize ? range(0, 30).filter(shownHere) : s.hereStars;
    if (kind === "protect") p = toggle(p, st);
    else h = toggle(h, st);
    update({ optimize: false, protectStars: p, hereStars: h });
  };
  const protectRange = range(Math.max(a, 15), Math.min(b, 18));
  const hereRange = range(Math.max(a, 15), b);
  const compareOf = (st: number) => exact.compare.find((c) => c.star === st);
  const steps = range(a, b).map((st) => ({ star: st, protect: exact.policy.protect[st], here: exact.policy.restoreHere[st], ...stepOf(options, st, exact.policy.protect[st]) }));
  const shatter = s.discount30 && s.destroyDown;

  return (
    <>
      <Columns>
        <Section title="조건">
          <GearPicker part={s.part} item={s.item} hide={["엠블렘"]} skip={(it) => it.part === "무기" && it.level === 250} onPart={(part) => update({ part })} onItem={(it) => update({ item: it.id, level: it.level })} />
          <ChipRow label="장비 레벨">
            {LEVELS.map((l) => <Chip key={l} on={s.level === l} onClick={() => update({ level: l, item: null })}>{l}제</Chip>)}
          </ChipRow>
          <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
            <Labeled label="현재">
              <Pick aria-label="현재 스타포스" className="w-24" value={String(a)} options={range(0, max).map((st) => ({ value: String(st), label: `${st}성` }))} onChange={(v) => update({ from: Number(v), to: Number(v) >= b ? Number(v) + 1 : b })} />
            </Labeled>
            <Labeled label="목표">
              <Pick aria-label="목표 스타포스" className="w-24" value={String(b)} options={range(a + 1, max + 1).map((st) => ({ value: String(st), label: `${st}성` }))} onChange={(v) => update({ to: Number(v) })} />
            </Labeled>
            <Labeled label="가격">
              <AmountInput aria-label="장비 가격" unit="억" decimal value={s.itemPrice} onValue={(v) => update({ itemPrice: v })} placeholder="0" className="w-32" />
            </Labeled>
          </div>

          <div className="flex flex-col gap-inline border-t pt-group">
            <ChipRow label="MVP">
              {MVP.map((m) => <Chip key={m.value} on={s.mvp === m.value} onClick={() => update({ mvp: m.value })}>{m.label}</Chip>)}
            </ChipRow>
            <ChipRow label="이벤트">
              <Chip on={s.pcRoom} onClick={() => update({ pcRoom: !s.pcRoom })}>PC방</Chip>
              <Chip on={shatter} onClick={() => update({ discount30: !shatter, destroyDown: !shatter })}>샤타포스</Chip>
              <Chip on={s.discount30} onClick={() => update({ discount30: !s.discount30 })}>30% 할인</Chip>
              <Chip on={s.destroyDown} onClick={() => update({ destroyDown: !s.destroyDown })}>파괴 30% 감소</Chip>
              <Chip on={s.event51015} onClick={() => update({ event51015: !s.event51015 })}>5·10·15성 100%</Chip>
              <Chip on={s.onePlus} onClick={() => update({ onePlus: !s.onePlus })}>10성 이하 1+1</Chip>
            </ChipRow>
          </div>

          <div className="flex flex-col gap-inline border-t pt-group">
            <label className="flex items-center justify-between gap-inline text-sm font-medium" title="성마다 파괴 방지·복구 방법을 평균 비용이 적은 쪽으로">
              가장 싼 방법 자동 선택
              <Switch checked={s.optimize} onCheckedChange={(v) => update({ optimize: v })} />
            </label>
            {hereRange.length === 0 ? (
              <p className="text-xs text-muted-foreground">이 구간은 파괴되지 않아요</p>
            ) : (
              <>
                {protectRange.length > 0 && (
                  <ChipRow label="파괴 방지">
                    {protectRange.map((st) => {
                      const c = compareOf(st);
                      const title = c?.protectOn != null && c.protectOff != null ? `방지 함 ${meso(c.protectOn)} · 안 함 ${meso(c.protectOff)}` : undefined;
                      return <Chip key={st} on={shownProtect(st)} title={title} onClick={() => pickStar("protect", st)}>{st}성</Chip>;
                    })}
                  </ChipRow>
                )}
                <ChipRow label="그 자리 복구 (나머지는 12성 복구)">
                  {hereRange.map((st) => {
                    const c = compareOf(st);
                    const title = c?.here != null && c.fallback != null ? `그 자리 ${meso(c.here)} · 12성 ${meso(c.fallback)}` : undefined;
                    return <Chip key={st} on={shownHere(st)} title={title} onClick={() => pickStar("here", st)}>{st}성</Chip>;
                  })}
                </ChipRow>
              </>
            )}
          </div>
        </Section>

        <Section title="결과">
          <Headline label={`${a}성 → ${b}성 기대값 (평균)`} value={meso(exact.expect.cost)} sub={`평균 파괴 ${count2(exact.expect.destroys)}회 · 노작 ${count2(exact.expect.items)}개 · 노작·복구 메소 포함`} />
          {summary ? (
            <QuantileCurve quantiles={summary.quantiles} mean={summary.mean} text={(v) => `${shortKo(v)} 메소`} title={(v) => fullKo(Math.round(v))} label="확률별 강화 비용" />
          ) : (
            <div className="flex justify-center py-section"><Spinner /></div>
          )}
          <InfoList
            items={[
              ["평균은", summary ? `하위 ${Math.round(summary.meanRank * 100)}%쯤` : "-"],
              ["안 터지고 성공", summary ? pct(summary.noDestroy) : "-"],
              ["평균 강화 횟수", `${num(Math.round(exact.expect.tries))}번`],
            ]}
          />
        </Section>
      </Columns>

      {b > a && (
        <SectionTabs title="구간별 기대값" tabs={[{ key: "sum", label: "0성부터" }, { key: "step", label: "단계별" }]} value={tab} onChange={setTab}>
          {tab === "sum" ? (
            <SimpleTable
              head={["구간", "평균 파괴", "평균 비용"]}
              tone={(i) => (fromZeroRows[i].to === b ? "primary" : undefined)}
              rows={fromZeroRows.map((c) => [`0 → ${c.to}`, <span key="d" className="font-mono tabular-nums">{count2(c.destroys)}번</span>, <span key="c" className="font-mono whitespace-nowrap tabular-nums">{formatKo(c.cost)}</span>])}
            />
          ) : (
            <SimpleTable
              head={["단계", "성공", "파괴", "1회 비용", "파괴되면"]}
              rows={steps.map((st) => [
                `${st.star} → ${st.star + 1}`,
                <span key="s" className="font-mono tabular-nums">{pct(st.success)}</span>,
                <span key="d" className="font-mono tabular-nums">{st.destroy ? pct(st.destroy) : "-"}</span>,
                <span key="c" className="font-mono whitespace-nowrap tabular-nums">{formatKo(st.cost)}</span>,
                st.protect && canProtect(st.star) ? "파괴 방지" : !st.destroy ? "" : st.here ? `${restoreStar(st.star)}성 복구 (노작 ${restoreItems(st.star)}개 + ${formatKo(restoreMeso(s.level, st.star))})` : "12성 복구 (노작 1개)",
              ])}
            />
          )}
        </SectionTabs>
      )}
    </>
  );
}
