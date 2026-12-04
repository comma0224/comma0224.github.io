import { Button } from "@/components/ui/button";
import { formatKo } from "@/lib/ko-number";
import { dailyMesoCap } from "@/lib/maple/meso";
import { HUNT_GAPS, KILLS_PER_MOB } from "@/lib/maple/monsters";
import { Choice, NumberInput } from "@/components/maple/inputs";
import { BONUS_GROUPS, BONUS_TILES, bonusIcon } from "./bonus";
import { huntAt, huntHoursAt, RUNE_LINK, type Plan } from "./sim";
import { Block, InputTile, Labeled, TileGrid, ToggleTile } from "./tile";
import { num } from "@/lib/format";

export type Picked = Record<string, number>;

// 사냥 — 몬스터 레벨 기준·하루 사냥(시간 / 메소 제한 — 사용자 10-31)·추가 경험치·룬(에반 링크)·부스터 / 경험치 증가 요소 칸
export function HuntSection({ plan, set, picked, onPick, level }: { plan: Plan; set: (p: Partial<Plan>) => void; picked: Picked; onPick: (next: Picked) => void; level: number | null }) {
  const meso = plan.huntMode === "meso";
  const map = level ? huntAt(plan, level).map : null;
  const listed = Object.values(picked).reduce((s, v) => s + v, 0);
  const numField = (key: "huntHours" | "huntBonus" | "boosters", label: string, unit: string, decimal = false) => (
    <NumberInput className="w-28" aria-label={label} unit={unit} decimal={decimal} value={plan[key] ?? 0} placeholder="0" onNumber={(n) => set({ [key]: n })} />
  );
  const pick = (id: string, value: number) => {
    const next = { ...picked, [id]: value };
    if (!value) delete next[id];
    onPick(next);
    set({ huntBonus: Object.values(next).reduce((s, v) => s + v, 0) });
  };

  return (
    <>
      <Block title="사냥">
        <Labeled label="몬스터 레벨">
          <span className="flex flex-wrap gap-inline">
            {HUNT_GAPS.map((g) => (
              <Button key={g.gap} size="sm" variant={plan.huntGap === g.gap ? "default" : "outline"} aria-pressed={plan.huntGap === g.gap} onClick={() => set({ huntGap: g.gap })}>
                {g.label} ({g.rate}배)
              </Button>
            ))}
          </span>
        </Labeled>
        <div className="grid grid-cols-2 gap-group @xl:grid-cols-4">
          <Labeled label="하루 사냥">
            <span className="flex flex-col gap-tight">
              <span className="flex gap-tight">
                <Button size="xs" variant={meso ? "outline" : "default"} aria-pressed={!meso} onClick={() => set({ huntMode: "hours" })}>
                  시간
                </Button>
                <Button size="xs" variant={meso ? "default" : "outline"} aria-pressed={meso} onClick={() => set({ huntMode: "meso" })} title="필드 메소 획득 제한까지 — 하루 상한 ÷ (시간당 처치 수 × 몬스터 레벨 × 7.5 메소)">
                  메소 제한
                </Button>
              </span>
              {meso ? (
                <span className="text-xs text-muted-foreground tabular-nums" title={map ? `${map.region} ${map.name} · 시간당 ${num(map.mobs * KILLS_PER_MOB)}마리` : undefined}>
                  {level ? `약 ${huntHoursAt(plan, level).toFixed(1)}시간 · 상한 ${formatKo(dailyMesoCap(level))}` : "-"}
                </span>
              ) : (
                numField("huntHours", "하루 사냥 시간", "시간", true)
              )}
            </span>
          </Labeled>
          <Labeled label="추가 경험치 합계">{numField("huntBonus", "추가 경험치", "%", true)}</Labeled>
          <Labeled label="에반 링크 (룬 시간)">
            <Choice className="w-32" label="에반 링크 레벨" value={plan.runeLink} options={RUNE_LINK.map((v, i) => [i as Plan["runeLink"], i ? `${i}레벨 +${v}%` : "없음"])} onChange={(v) => set({ runeLink: v })} />
          </Labeled>
          <Labeled label="부스터 (하루)">{numField("boosters", "하루 부스터 개수", "개")}</Labeled>
        </div>
      </Block>

      <Block
        title="경험치 증가 요소"
        actions={
          <>
            {listed > 0 && (
              <Button size="xs" variant="ghost" onClick={() => (onPick({}), set({ huntBonus: 0 }))}>
                모두 끄기
              </Button>
            )}
            <span className="text-sm font-medium tabular-nums">{num(listed)}%</span>
          </>
        }
      >
        {BONUS_GROUPS.map((g) => (
          <div key={g} className="flex flex-col gap-inline">
            <h4 className="text-xs text-muted-foreground">{g}</h4>
            <TileGrid>
              {BONUS_TILES.filter((t) => t.group === g).map((t) => {
                const value = picked[t.id] ?? 0;
                const title = `${t.name}${t.note ? ` — ${t.note}` : ""}`;
                const name = t.short ?? t.name;
                if (t.value !== undefined) {
                  const on = value === t.value;
                  return <ToggleTile key={t.key} icon={bonusIcon(t.icon)} name={name} title={title} value={`+${t.value}%`} on={on} onToggle={() => pick(t.id, on ? 0 : t.value!)} />;
                }
                // 불러온 값이 선택지에 없으면 그 값도
                const options: [number, string][] = t.options
                  ? [[0, "없음"], ...t.options.map(([l, v]): [number, string] => [v, l.endsWith("%") ? l : `${l} ${v}%`]), ...(value && !t.options.some(([, v]) => v === value) ? [[value, `${value}%`] as [number, string]] : [])]
                  : [];
                return (
                  <InputTile key={t.key} icon={bonusIcon(t.icon)} name={name} title={title} on={value > 0}>
                    {t.options ? <Choice label={title} value={value} options={options} onChange={(v) => pick(t.id, v)} /> : <NumberInput aria-label={title} unit="%" decimal value={value} placeholder="0" onNumber={(n) => pick(t.id, n)} />}
                  </InputTile>
                );
              })}
            </TileGrid>
          </div>
        ))}
      </Block>
    </>
  );
}
