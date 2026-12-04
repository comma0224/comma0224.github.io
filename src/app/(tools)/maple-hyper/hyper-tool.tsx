"use client";

import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Labeled } from "@/components/kit/labeled";
import { NumTable } from "@/components/kit/num-table";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";
import { isObject, localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { COST, costTo, effectOf, pointsAt, STATS } from "./data";

interface Saved {
  level: string;
  levels: Record<string, number>;
}

const DEFAULT: Saved = { level: "260", levels: {} };
const store = localValue<Saved>("maple-hyper:state", DEFAULT, (v) => (isObject(v) && isObject(v.levels) && typeof v.level === "string" ? (v as unknown as Saved) : undefined));
const effectText = (n: number) => (Number.isInteger(n) ? num(n) : n.toFixed(1));

export function HyperTool() {
  const s = store.use();
  const update = (next: Partial<Saved>) => store.set({ ...s, ...next });

  const charLevel = Math.floor(toAmount(s.level) ?? 0);
  const total = pointsAt(charLevel);
  const used = STATS.reduce((sum, st) => sum + costTo(s.levels[st.type] ?? 0), 0);
  const left = total - used;

  return (
    <Columns>
      <Section title="스탯" action={<Button size="sm" variant="ghost" onClick={() => update({ levels: {} })}>모두 0으로</Button>}>
        <div className="flex flex-col">
          {STATS.map((st) => {
            const lv = s.levels[st.type] ?? 0;
            return (
              <div key={st.type} className={cn("flex items-center gap-inline border-b py-tight text-sm last:border-0", lv > 0 && "bg-primary-soft")}>
                <span className="min-w-0 flex-1 break-keep">{st.label}</span>
                <Pick aria-label={`${st.label} 레벨`} className="w-20" options={Array.from({ length: st.max + 1 }, (_, n) => ({ value: String(n), label: String(n) }))} value={String(lv)} onChange={(v) => update({ levels: { ...s.levels, [st.type]: Number(v) } })} />
                <span className="w-20 text-right font-mono whitespace-nowrap tabular-nums">{lv ? `+${effectText(effectOf(st, lv))}${st.unit}` : "-"}</span>
                <span className="w-10 text-right font-mono text-muted-foreground tabular-nums" title="다음 레벨 포인트">{lv < st.max ? COST[lv] : "최대"}</span>
              </div>
            );
          })}
        </div>
      </Section>

      <div className="flex flex-col gap-section">
        <Section title="포인트">
          <Labeled label="캐릭터 레벨">
            <AmountInput aria-label="캐릭터 레벨" unit="레벨" value={s.level} placeholder="260" onValue={(level) => update({ level })} className="w-32" />
          </Labeled>
          <StatTiles items={[["받은 포인트", num(total)], ["쓴 포인트", num(used)], ["남은 포인트", num(left)]]} />
          {charLevel > 0 && charLevel < 140 && <Notice variant="info">하이퍼 스탯은 140레벨부터 받아요.</Notice>}
          {left < 0 && <Notice variant="warning">포인트가 {num(-left)} 모자라요..</Notice>}
        </Section>
        <Section title="레벨별 필요 포인트">
          <NumTable head={["레벨", "필요", "누적"]} rows={COST.map((c, i) => [`${i + 1}`, c, costTo(i + 1)] as const)} />
        </Section>
      </div>
    </Columns>
  );
}
