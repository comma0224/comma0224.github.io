"use client";

import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { SimpleTable } from "@/components/kit/simple-table";
import { Check } from "@/components/form";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { GameIcon } from "@/components/maple/game-icon";
import { num } from "@/lib/format";
import { isObject, localValue, useNow } from "@/lib/local-value";
import { bossImage } from "@/lib/maple/bosses";
import { formatDay, localToday, thursdayOf } from "@/lib/maple/day";
import { gainOf, type LiberationConfig, type Pick as BossPick, simulate } from "@/lib/maple/liberation";
import { cn } from "@/lib/utils";

interface Saved {
  stage: number;
  have: string;
  picks: Record<string, BossPick>;
  pass: boolean;
  cleared: boolean;
}

const DEFAULT: Saved = { stage: 0, have: "", picks: {}, pass: false, cleared: false };
const PARTY = [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n}인` }));
const NONE = "none";
const stores = new Map<string, ReturnType<typeof localValue<Saved>>>();
const storeOf = (key: string) => {
  if (!stores.has(key)) stores.set(key, localValue<Saved>(key as `${string}:${string}`, DEFAULT, (v) => (isObject(v) && isObject(v.picks) && typeof v.stage === "number" ? { ...DEFAULT, ...(v as Partial<Saved>) } : undefined)));
  return stores.get(key)!;
};

/** 제네시스 해방·데스티니 초월 공용 화면 — 설정(config)만 바꿔 쓴다. 주간 보스로 재화를 모아 단계별 완료 주를 어림 */
export function LiberationCalc({ config }: { config: LiberationConfig }) {
  const store = storeOf(config.storeKey);
  const s = store.use();
  const now = useNow(60_000);
  const update = (next: Partial<Saved>) => store.set({ ...s, ...next });
  const setPick = (name: string, next: Partial<BossPick>) => update({ picks: { ...s.picks, [name]: { ...(s.picks[name] ?? { difficulty: NONE, party: 1 }), ...next } } });

  const weekStart = now === null ? null : thursdayOf(localToday(now));
  const typed = toAmount(s.have) ?? 0;
  const have = Math.min(config.max, Math.floor(typed));
  const result = weekStart === null ? null : simulate(config, { stage: s.stage, have, picks: s.picks, pass: s.pass, clearedThisWeek: s.cleared, weekStart });
  const total = config.stages.slice(s.stage).reduce((sum, st) => sum + st.need, 0);
  const multiplier = s.pass && config.pass ? config.pass.multiplier : 1;
  const last = result?.done.at(-1);
  // 올해면 연도를 빼고, 해가 넘어가면 연도까지(몇 년 걸리는 데스티니에서 '11월 23일'만 보이지 않게)
  const thisYear = weekStart === null ? null : new Date(weekStart).getUTCFullYear();
  const shortDate = (date: number) => (new Date(date).getUTCFullYear() === thisYear ? formatDay(date).replace(/^\d+년 /, "") : formatDay(date));
  const weekText = (week: number) => (week === 0 ? "이번 주" : `${week}주 뒤`);

  return (
    <Columns>
      <div className="flex flex-col gap-section">
        <Section title="진행 상황">
          <div className="grid gap-group @md:grid-cols-2">
            <Labeled label="진행 중인 단계">
              <Pick aria-label="진행 중인 단계" options={config.stages.map((st, i) => ({ value: String(i), label: `${i + 1}. ${st.name} (${num(st.need)})` }))} value={String(s.stage)} onChange={(v) => update({ stage: Number(v) })} />
            </Labeled>
            <Labeled label={`보유한 ${config.unit}`}>
              <AmountInput aria-label={`보유한 ${config.unit}`} unit="개" value={s.have} onValue={(v) => update({ have: v })} placeholder="0" />
            </Labeled>
          </div>
          {typed > config.max && <p className="text-xs text-warning-text">최대 {num(config.max)}개까지 가질 수 있어서 {num(config.max)}개로 계산해요.</p>}
          <div className="flex flex-wrap items-center gap-x-group gap-y-inline">
            <Check checked={s.cleared} onChange={(v) => update({ cleared: v })}>이번 주 보스는 이미 잡음</Check>
            {config.pass && <Check checked={s.pass} onChange={(v) => update({ pass: v })}>{config.pass.label}</Check>}
          </div>
        </Section>

        <Section title="잡는 보스">
          <div className="flex flex-col">
            {config.bosses.map((b) => {
              const p = s.picks[b.name];
              const gain = gainOf(b, p, multiplier);
              const img = bossImage(b.name);
              return (
                <div key={b.name} className={cn("flex items-center gap-inline border-b py-tight last:border-0", gain > 0 && "bg-primary-soft")}>
                  {img && <GameIcon src={img} size={28} />}
                  <span className="min-w-0 flex-1 text-sm break-keep">
                    {b.name}
                    {b.monthly && <span className="block text-xs text-muted-foreground">월 1회</span>}
                  </span>
                  <Pick
                    aria-label={`${b.name} 난이도`}
                    className="w-28"
                    options={[{ value: NONE, label: "안 잡음" }, ...Object.entries(b.levels).map(([d, v]) => ({ value: d, label: `${d} (${v})` }))]}
                    value={p && b.levels[p.difficulty] ? p.difficulty : NONE}
                    onChange={(v) => setPick(b.name, { difficulty: v })}
                  />
                  <Pick aria-label={`${b.name} 파티 인원`} className="w-20" options={PARTY} value={String(p?.party ?? 1)} onChange={(v) => setPick(b.name, { party: Number(v) })} disabled={!gain} />
                  <span className="w-10 text-right font-mono text-sm tabular-nums">{gain || "-"}</span>
                </div>
              );
            })}
          </div>
        </Section>
      </div>

      <Section title="예상 완료">
        {!result ? null : s.stage >= config.stages.length ? (
          <EmptyState title="모든 단계를 마쳤어요." />
        ) : result.weekly + result.monthly === 0 ? (
          <EmptyState title="잡는 보스를 골라 주세요" />
        ) : (
          <>
            {result.finished && last ? (
              <Headline label="모든 단계 완료" value={weekText(last.week)} sub={`${formatDay(last.date)} 시작 주`} />
            ) : (
              <Notice variant="warning">10년 안에 끝나지 않아요.. 잡는 보스를 늘려 주세요.</Notice>
            )}
            <InfoList
              items={[
                ["남은 필요량", `${num(Math.max(0, total - have))}개`],
                ["한 주 획득량", `${num(result.weekly)}개`],
                ...(result.monthly ? ([["월간 보스 (달마다)", `${num(result.monthly)}개`]] as [string, string][]) : []),
              ]}
            />
            <SimpleTable
              head={["단계", "필요", "완료 예상"]}
              tone={(i) => (i < s.stage ? "muted" : undefined)}
              rows={config.stages.map((st, i) => {
                const d = result.done.find((x) => x.stage === i);
                return [
                  `${i + 1}. ${st.name}`,
                  num(st.need),
                  i < s.stage ? "완료" : d ? <span key="d" className="whitespace-nowrap">{weekText(d.week)} <span className="text-xs text-muted-foreground">{shortDate(d.date)}</span></span> : "-",
                ];
              })}
            />
          </>
        )}
      </Section>
    </Columns>
  );
}
