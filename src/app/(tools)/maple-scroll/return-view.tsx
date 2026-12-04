"use client";

import type { ReactNode } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { SimpleTable } from "@/components/kit/simple-table";
import { Chip, ChipRow } from "@/components/maple/chip";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { formatKo } from "@/lib/ko-number";
import { isObject, localValue } from "@/lib/local-value";
import { atLeast, CHAOS_GAIN, type ReturnInput, solveReturn } from "./return-scroll";

interface Prices {
  scroll60: string;
  scroll100: string;
  ret: string;
}
interface Saved extends Prices {
  rate: 0.6 | 1;
  attack: number;
  stat: number;
  count: string;
}
const DEFAULT: Saved = { scroll60: "500,000", scroll100: "300,000,000", ret: "400,000,000", rate: 0.6, attack: 6, stat: 0, count: "1" };
const store = localValue<Saved>("maple-scroll:return", DEFAULT, (v) => (isObject(v) && typeof v.ret === "string" ? { ...DEFAULT, ...(v as Partial<Saved>) } : undefined));

const ATTACKS = [6, 4, 3];
const MAX_COUNT = 30;
const STATS = [0, 1, 2, 3, 4, 6];
const pct = (p: number) => `${(p * 100).toFixed(p < 0.01 ? 4 : 2)}%`;
const meso = (n: number) => `${formatKo(n)} 메소`;

/** 놀긍 리턴작 기대 비용 — 주문서 계산기의 '리턴작' 방식 */
export function ReturnView({ modes }: { modes: ReactNode }) {
  const s = store.use();
  const update = (next: Partial<Saved>) => store.set({ ...s, ...next });

  const ret = toAmount(s.ret) ?? 0;
  const price60 = toAmount(s.scroll60) ?? 0;
  const price100 = toAmount(s.scroll100) ?? 0;
  const wanted = Math.max(1, Math.floor(toAmount(s.count) ?? 1));
  const n = Math.min(MAX_COUNT, wanted);
  const input = (scrollRate: 0.6 | 1, a = s.attack, st = s.stat): ReturnInput => ({ scrollRate, scrollPrice: scrollRate === 1 ? price100 : price60, returnPrice: ret, attack: a, stat: st, count: n });
  const result = ret > 0 ? solveReturn(input(s.rate)) : null;

  // 목표별 1작 평균 — 60%·100% 견주기
  const compare = STATS.map((st) => ({
    id: st,
    label: `공/마 ${s.attack}${st ? ` + 주스탯 ${st}` : ""}`,
    chance: atLeast(s.attack) * (st ? atLeast(st) : 1),
    r60: solveReturn(input(0.6, s.attack, st)),
    r100: solveReturn(input(1, s.attack, st)),
  }));

  return (
    <>
      <Columns>
        <Section title="조건">
          {modes}
          <ChipRow label="놀긍">
            <Chip on={s.rate === 0.6} onClick={() => update({ rate: 0.6 })}>60%</Chip>
            <Chip on={s.rate === 1} onClick={() => update({ rate: 1 })}>100%</Chip>
          </ChipRow>
          <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
            <ChipRow label="목표 공/마">
              {ATTACKS.map((a) => <Chip key={a} on={s.attack === a} onClick={() => update({ attack: a })}>{a === 6 ? "6" : `${a} 이상`}</Chip>)}
            </ChipRow>
            <ChipRow label="목표 주스탯">
              {STATS.map((st) => <Chip key={st} on={s.stat === st} onClick={() => update({ stat: st })}>{st === 0 ? "안 봄" : st === 6 ? "6" : `${st} 이상`}</Chip>)}
            </ChipRow>
          </div>
          <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
            <Labeled label="리턴작 할 횟수">
              <AmountInput aria-label="리턴작 할 횟수" unit="작" value={s.count} onValue={(v) => update({ count: v })} className="w-24" />
            </Labeled>
            <Labeled label="리턴 스크롤 1장">
              <AmountInput aria-label="리턴 스크롤 가격" unit="메소" value={s.ret} onValue={(v) => update({ ret: v })} className="w-44" />
            </Labeled>
            <Labeled label="놀긍 60% 1장">
              <AmountInput aria-label="놀긍 60% 가격" unit="메소" value={s.scroll60} onValue={(v) => update({ scroll60: v })} className="w-40" />
            </Labeled>
            <Labeled label="놀긍 100% 1장">
              <AmountInput aria-label="놀긍 100% 가격" unit="메소" value={s.scroll100} onValue={(v) => update({ scroll100: v })} className="w-44" />
            </Labeled>
          </div>
          {wanted > MAX_COUNT && <p className="text-xs text-danger-text">리턴작은 {MAX_COUNT}작까지 계산해요..</p>}
        </Section>

        <Section title="결과">
          {!result ? (
            <EmptyState title="리턴 스크롤 가격을 넣어 주세요" />
          ) : (
            <>
              <Headline label={`${n}작 평균 비용`} value={meso(result.total)} sub={`1작 평균 ${meso(result.perSlot)}`} />
              <InfoList
                items={[
                  ["한 번에 목표", pct(result.chance)],
                  ["1작 평균 시도", `${result.attempts.toFixed(1)}번`],
                  [`${n}작 중앙값`, meso(result.median)],
                  [`${n}작 운 나쁠 때`, `${meso(result.unlucky)} (10% 는 이보다 더)`],
                ]}
              />
            </>
          )}
        </Section>
      </Columns>
      <Section title="목표별 1작 평균">
        <SimpleTable
          head={["목표", "놀긍 성공 시 확률", "60%", "100%"]}
          tone={(i) => (compare[i].id === s.stat ? "primary" : undefined)}
          rows={compare.map((r) => [r.label, pct(r.chance), r.r60 ? formatKo(r.r60.perSlot) : "-", r.r100 ? formatKo(r.r100.perSlot) : "-"])}
        />
        <p className="text-xs text-muted-foreground">옵션마다 놀긍 결과 — {CHAOS_GAIN.map(([v, p]) => `+${v} ${pct(p)}`).join(" · ")}</p>
      </Section>
    </>
  );
}
