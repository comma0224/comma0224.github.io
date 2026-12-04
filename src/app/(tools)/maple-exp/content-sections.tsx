import { Button } from "@/components/ui/button";
import { Check } from "@/components/form";
import { formatKo } from "@/lib/ko-number";
import { ALL_QUESTS, DAILY_QUESTS, MVP_GRADES, questIcon } from "@/lib/maple/content";
import { Choice, NumberInput } from "@/components/maple/inputs";
import { type EpicId, type Grade, type Plan } from "./sim";
import { Block, Labeled, TileGrid, ToggleTile } from "./tile";

// 매일·매주 컨텐츠 — 몬스터파크·일일 퀘스트(지역별)·트레저 헌터 / 익몬·에픽 던전·잠수맵

const EPICS: [EpicId, string][] = [
  ["auto", "자동"],
  ["", "안 함"],
  ["highMountain", "하이마운틴 (260~)"],
  ["anglerCompany", "앵글러 컴퍼니 (270~)"],
  ["nightmareParadise", "악몽선경 (280~)"],
  ["aurumRegis", "아우룸 레기스 (290~)"],
];
const GRADES = ["레어", "에픽", "유니크", "레전드리"];
const counts = (n: number, unit: string) => Array.from({ length: n + 1 }, (_, i): [number, string] => [i, `${i}${unit}`]);
const AREAS = [
  ["arcane", "아케인 리버"],
  ["tenebris", "테네브리스"],
  ["grandis", "그란디스"],
] as const;

export function ContentSections({ plan, set, level }: { plan: Plan; set: (p: Partial<Plan>) => void; level: number | null }) {
  const num = (key: "parkBonus" | "grandisBonus" | "mvpWeekHours" | "vipWeekHours", label: string, unit: string) => (
    <NumberInput className="w-28" aria-label={label} unit={unit} decimal value={plan[key] || 0} placeholder="0" onNumber={(n) => set({ [key]: n })} />
  );
  return (
    <>
      <Block title="매일">
        <div className="grid gap-group @md:grid-cols-2">
          <Labeled label="몬스터파크 · 퇴장 보너스">
            <span className="flex items-center gap-inline">
              <Choice className="w-24" label="몬스터파크 하루 판 수" value={plan.monsterPark} options={counts(7, "판")} onChange={(v) => set({ monsterPark: v })} />
              {num("parkBonus", "몬스터파크 퇴장 경험치 보너스", "%")}
            </span>
          </Labeled>
          <Labeled label="그란디스 일일퀘스트 보너스">{num("grandisBonus", "그란디스 일일퀘스트 경험치 보너스", "%")}</Labeled>
          {(["gold", "diamond"] as const).map((k) => (
            <Labeled key={k} label={k === "gold" ? "트레저 헌터 골드 박스" : "트레저 헌터 다이아 박스 (230~)"}>
              <span className="flex items-center gap-inline">
                <Choice className="w-24" label={`${k === "gold" ? "골드" : "다이아"} 박스 수`} value={plan[`${k}Boxes`]} options={counts(10, "개")} onChange={(v) => set({ [`${k}Boxes`]: v })} />
                <Choice className="w-28" label={`${k === "gold" ? "골드" : "다이아"} 박스 평균 등급`} value={plan[`${k}Grade`]} options={GRADES.map((g, i): [Grade, string] => [i as Grade, g])} onChange={(v) => set({ [`${k}Grade`]: v })} />
              </span>
            </Labeled>
          ))}
        </div>
        {plan.goldBoxes + plan.diamondBoxes > 10 && <p className="text-sm text-warning">트레저 헌터 박스는 하루 10개까지 나와요</p>}
        <div className="flex flex-col gap-inline">
          <div className="flex items-center gap-inline">
            <h4 className="text-sm font-medium">일일 퀘스트</h4>
            <Button size="xs" variant="ghost" onClick={() => set({ quests: ALL_QUESTS })}>
              모두
            </Button>
            <Button size="xs" variant="ghost" onClick={() => set({ quests: [] })}>
              해제
            </Button>
          </div>
          {AREAS.map(([id, name]) => (
            <div key={id} className="flex flex-col gap-tight">
              <h5 className="text-xs text-muted-foreground">{name}</h5>
              <TileGrid>
                {DAILY_QUESTS.filter((q) => q.area === id).map((q) => {
                  const on = plan.quests.includes(q.id);
                  const locked = level !== null && level < q.from;
                  return (
                    <ToggleTile
                      key={q.id}
                      icon={questIcon(q.id)}
                      name={q.name}
                      title={`${q.name} — ${q.from}레벨부터 · 1회 ${formatKo(q.exp)}`}
                      value={locked ? `${q.from}레벨부터` : formatKo(q.exp)}
                      on={on}
                      dim={locked}
                      onToggle={() => set({ quests: on ? plan.quests.filter((x) => x !== q.id) : [...plan.quests, q.id] })}
                    />
                  );
                })}
              </TileGrid>
            </div>
          ))}
        </div>
      </Block>

      <Block title="매주 (목요일 초기화)">
        <div className="grid gap-group @md:grid-cols-2">
          <Labeled label="익스트림 몬스터파크 · 추가 경험치">
            <span className="flex h-7 items-center gap-inline">
              <span className="w-20">
                <Check checked={plan.extremePark} onChange={(v) => set({ extremePark: v })}>
                  함
                </Check>
              </span>
              <Choice className="w-24" label="익몬 추가 경험치" value={plan.extremeBonus} disabled={!plan.extremePark} options={[0, 5, 10, 20, 30, 40, 50].map((n): [number, string] => [n, `+${n}%`])} onChange={(v) => set({ extremeBonus: v })} />
            </span>
          </Labeled>
          <Labeled label="에픽 던전 · 보너스 단계">
            <span className="flex items-center gap-inline">
              <Choice className="min-w-0 flex-1 md:max-w-56" label="에픽 던전" value={plan.epic} options={EPICS} onChange={(v) => set({ epic: v })} />
              <Choice
                className="w-24 shrink-0"
                label="에픽 던전 보너스"
                value={plan.epicTier}
                disabled={!plan.epic}
                options={[
                  [0, "기본"],
                  [1, "1단계"],
                  [2, "2단계"],
                ]}
                onChange={(v) => set({ epicTier: v })}
              />
            </span>
          </Labeled>
          <Labeled label="잠수맵 MVP 리조트 (한 주)">
            <span className="flex items-center gap-inline">
              {/* 등급을 고르면 그 등급의 주간 시간 */}
              <Choice className="w-28" label="MVP 등급" value={plan.mvpGrade} options={MVP_GRADES.map((g, i): [number, string] => [i, i ? g.name : "MVP 없음"])} onChange={(g) => set({ mvpGrade: g, mvpWeekHours: MVP_GRADES[g].hours })} />
              {num("mvpWeekHours", "MVP 리조트 한 주 시간", "시간")}
            </span>
          </Labeled>
          <Labeled label="잠수맵 VIP 사우나 (한 주)">{num("vipWeekHours", "VIP 사우나 한 주 시간", "시간")}</Labeled>
        </div>
        <Check checked={plan.weeklyDoneThisWeek} onChange={(v) => set({ weeklyDoneThisWeek: v })}>
          이번 주 주간 컨텐츠는 이미 했어요
        </Check>
      </Block>
    </>
  );
}
