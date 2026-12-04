"use client";

import { ChevronRight } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatKo } from "@/lib/ko-number";
import { ALL_QUESTS, TREASURE_DEFAULT } from "@/lib/maple/content";
import { formatDay, localToday, thursdayOf } from "@/lib/maple/day";
import { applyItems, countToTarget, EXP_ITEMS, expBetween, fromPercent, levelText, remainingTo, type LevelState } from "@/lib/maple/exp";
import { MAX_LEVEL, needOf } from "@/lib/maple/exp-table";
import { isObject, localValue, useNow } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { Choice, TextNumber, toNumber } from "@/components/maple/inputs";
import { ContentSections } from "./content-sections";
import { HuntSection, type Picked } from "./hunt-section";
import { LevelTable } from "./level-table";
import { applyPersonal, dailyParts, huntAt, simulateLevel, weeklyParts, type Plan } from "./sim";
import { Block, Labeled } from "./tile";
import { num } from "@/lib/format";
import { T } from "@/lib/i18n";

// 레벨업 계산 — 레벨·경험치·경험치 증가 요소를 넣으면 목표까지 걸리는 날을 어림한다. 입력은 이 브라우저가 기억.
// 넓은 화면은 입력 | 결과(오른쪽에 붙어 있음) 2열

const MAX_COUNT = 9999;
const autoTarget = (level: number) => Math.min(MAX_LEVEL, Math.floor(level / 5) * 5 + 5);

interface Saved {
  level: string;
  percent: string;
  /** 직접 넣은 목표 레벨 */
  target: string;
  targetMode: "five" | "custom";
  item: string;
  count: string;
  /** 퍼스널 EXP 교환권 개수(지금 바로 씀) */
  personal: string;
  plan: Plan;
  picked: Picked;
}

const DEFAULT_PLAN: Plan = {
  monsterPark: 2, parkBonus: 0, quests: ALL_QUESTS, grandisBonus: 0,
  goldBoxes: TREASURE_DEFAULT.gold, goldGrade: TREASURE_DEFAULT.grade, diamondBoxes: TREASURE_DEFAULT.diamond, diamondGrade: TREASURE_DEFAULT.grade,
  mvpGrade: 0, mvpWeekHours: 0, vipWeekHours: 0,
  huntHours: 0, huntBonus: 260, huntGap: 0, runeLink: 0, boosters: 0,
  extremePark: true, extremeBonus: 0, epic: "auto", epicTier: 1, weeklyDoneThisWeek: false,
};
// 기본 도핑 — 3배 경험치 쿠폰 · 추가 경험치 쿠폰 50% · 익스트림 골드(huntBonus 260 은 이 합계)
const DEFAULT: Saved = { level: "270", percent: "0", target: "", targetMode: "five", item: "adv-coupon", count: "", personal: "", plan: DEFAULT_PLAN, picked: { coupon: 200, extra: 50, gold: 10 } };

const stored = localValue<Partial<Saved>>("maple-exp:input", {}, (v) => (isObject(v) && isObject(v.plan) && isObject(v.picked) ? (v as Partial<Saved>) : undefined));

/** 입력값 → 상태(레벨 1~300, % 0~99.999). 잘못된 값이면 null */
function readLevel(level: string, percent: string): LevelState | null {
  const l = toNumber(level);
  const p = toNumber(percent) ?? 0;
  if (l === null || !Number.isInteger(l) || l < 1 || l > MAX_LEVEL || p >= 100) return null;
  return fromPercent(l, l >= MAX_LEVEL ? 0 : p);
}

function duration(hours: number) {
  if (!Number.isFinite(hours)) return "-";
  const m = Math.ceil(hours * 60);
  const h = Math.floor(m / 60);
  return h ? `${num(h)}시간${m % 60 ? ` ${m % 60}분` : ""}` : `${m}분`;
}

function Rows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-col text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-group border-b py-inline last:border-b-0">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right tabular-nums">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Headline({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="flex flex-col gap-tight rounded-md border p-group">
      <span className="text-xs text-muted-foreground">{label}</span>
      <b className="text-xl font-bold text-primary-text tabular-nums">{value}</b>
      <span className="text-xs text-muted-foreground tabular-nums">{sub}</span>
    </div>
  );
}

export function ExpCalc() {
  const now = useNow(60_000);
  const [s, setS] = useState<Saved>(DEFAULT);
  const [moreOpen, setMoreOpen] = useState(false);

  // 기억한 값으로 채운다(서버에서 그린 첫 화면은 기본값)
  useEffect(() => {
    const t = setTimeout(() => {
      const saved = stored.get();
      setS({ ...DEFAULT, ...saved, plan: { ...DEFAULT_PLAN, ...saved.plan } });
    });
    return () => clearTimeout(t);
  }, []);

  const update = (fn: (prev: Saved) => Saved) =>
    setS((prev) => {
      const next = fn(prev);
      stored.set(next);
      return next;
    });
  const patch = (p: Partial<Saved>) => update((prev) => ({ ...prev, ...p }));
  const today = now === null ? null : localToday(now);
  const week = today === null ? undefined : thursdayOf(today);
  const setPlan = (p: Partial<Plan>) => update((prev) => ({ ...prev, plan: { ...prev.plan, ...p, ...("weeklyDoneThisWeek" in p ? { weeklyDoneOn: week } : {}) } }));
  // '이번 주 주간 컨텐츠는 이미 했어요' 는 체크한 주에만
  const plan = { ...s.plan, weeklyDoneThisWeek: s.plan.weeklyDoneThisWeek && s.plan.weeklyDoneOn === week };

  const start = readLevel(s.level, s.percent);
  const goal = s.targetMode === "custom" ? Math.floor(toNumber(s.target) ?? 0) : start ? autoTarget(start.level) : 0;
  const goalOk = !!start && goal > start.level && goal <= MAX_LEVEL;
  const remain = start && goalOk ? remainingTo(start, goal) : null;

  // 비약·교환권 — 지금 바로 썼다고 보고 시작점을 옮김
  const item = EXP_ITEMS.find((i) => i.id === s.item) ?? EXP_ITEMS[0];
  const count = Math.min(MAX_COUNT, Math.floor(toNumber(s.count) ?? 0));
  const used = start && count > 0 && start.level >= item.min ? applyItems(start, item, count) : null;
  const need = start && goalOk ? countToTarget(start, item, goal, MAX_COUNT) : null;
  const personalCount = Math.min(10_000, Math.floor(toNumber(s.personal) ?? 0));
  const afterItems = used?.state ?? start;
  const personalUsed = afterItems && personalCount > 0 ? applyPersonal(afterItems, personalCount) : null;
  const simStart = personalUsed?.state ?? afterItems;

  const sim = simStart && goalOk && today !== null ? simulateLevel(plan, simStart, goal, today) : null;
  const hunt = start ? huntAt(plan, start.level) : null;
  const daily = start ? dailyParts(plan, start.level, false) : null;
  const weekly = start ? weeklyParts(plan, start.level) : null;
  const dayText = (d: number) => (d === 0 ? "오늘" : `${num(d + 1)}일째`);

  return (
    <div className="flex flex-col gap-section">
      <div className="flex flex-col gap-section md:flex-row md:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-section">
          <Block title="레벨">
            <div className="grid gap-group @md:grid-cols-2">
              <Labeled label="현재 레벨 · 경험치">
                <span className="flex items-center gap-inline">
                  <TextNumber className="w-24" aria-label="현재 레벨" unit="레벨" value={s.level} placeholder="260" onValue={(level) => patch({ level })} />
                  <TextNumber className="w-28" aria-label="현재 경험치 %" unit="%" decimal value={s.percent} placeholder="0" onValue={(percent) => patch({ percent })} />
                </span>
              </Labeled>
              <Labeled label="목표 레벨">
                <span className="flex items-center gap-inline">
                  <TextNumber className="w-28" aria-label="목표 레벨" unit="레벨" value={s.targetMode === "custom" ? s.target : goal ? String(goal) : ""} placeholder="280" onValue={(target) => patch({ target, targetMode: "custom" })} />
                  {(
                    [
                      ["five", "+5단위"],
                      ["custom", "직접"],
                    ] as const
                  ).map(([mode, label]) => (
                    <Button
                      key={mode}
                      size="xs"
                      variant={s.targetMode === mode ? "default" : "outline"}
                      aria-pressed={s.targetMode === mode}
                      // 직접으로 바꾸면 지금 자동 목표에서 이어서 고침
                      onClick={() => patch(mode === "custom" && s.targetMode !== "custom" && goal ? { targetMode: mode, target: String(goal) } : { targetMode: mode })}
                    >
                      {label}
                    </Button>
                  ))}
                </span>
              </Labeled>
            </div>
            {!start && <p className="text-sm text-warning">레벨은 1~300, 경험치는 100% 미만으로 넣어 주세요</p>}
          </Block>

          <HuntSection plan={plan} set={setPlan} picked={s.picked} onPick={(picked) => patch({ picked })} level={start?.level ?? null} />
          <ContentSections plan={plan} set={setPlan} level={start?.level ?? null} />

          <Block title="이벤트 아이템 (지금 바로 사용)">
            <Labeled label="성장의 비약 · EXP 교환권">
              <span className="flex flex-wrap items-center gap-inline">
                <Choice className="w-64 max-w-full" label="아이템" value={item.id} options={EXP_ITEMS.map((i): [string, string] => [i.id, i.name])} onChange={(v) => patch({ item: v })} />
                <TextNumber className="w-28" aria-label="개수" unit="개" value={s.count} placeholder="0" onValue={(c) => patch({ count: c })} />
              </span>
            </Labeled>
            {start &&
              (start.level < item.min ? (
                <p className="text-xs text-muted-foreground">{item.min}레벨부터 쓸 수 있어요</p>
              ) : (
                <p className="text-sm break-keep">
                  1개당 {formatKo(item.gain(start.level))}
                  {used && ` · ${num(count)}개 쓰면 +${formatKo(used.total)} → ${levelText(used.state)}`}
                  {goalOk && ` · Lv.${goal} 까지 ${need === null ? `${num(MAX_COUNT)}개 넘게` : `${num(need)}개`}`}
                </p>
              ))}
            <Labeled label="퍼스널 EXP 교환권 (260~)">
              <TextNumber className="w-28" aria-label="퍼스널 EXP 교환권 개수" unit="개" value={s.personal} placeholder="0" onValue={(personal) => patch({ personal })} />
            </Labeled>
            {personalUsed && (
              <p className="text-sm break-keep">
                {num(personalCount)}개 쓰면 +{formatKo(personalUsed.total)} → {levelText(personalUsed.state)}
              </p>
            )}
          </Block>
        </div>

        <Block title="결과" className="md:sticky md:top-group md:max-h-[calc(100vh-2rem)] md:w-104 md:shrink-0 md:overflow-y-auto">
          {!start || !goalOk || remain === null ? (
            <p className="text-sm text-muted-foreground">현재 레벨보다 높은 목표 레벨을 넣어 주세요</p>
          ) : (
            <>
              <div className="grid gap-inline @md:grid-cols-2">
                <Headline label={`Lv.${goal} 까지 남은 경험치`} value={formatKo(remain)} sub={`${num(remain)} EXP`} />
                <Headline label={`Lv.${goal} 도달`} value={!sim ? "-" : !sim.reached ? "10년 넘게" : dayText(sim.reached.day)} sub={sim?.reached ? formatDay(sim.reached.date) : "-"} />
              </div>
              <Rows
                rows={[
                  ["지금", levelText(start)],
                  ["이번 레벨 남은 경험치", formatKo(needOf(start.level) - start.exp)],
                  ["목표까지 진행률", `${((1 - remain / expBetween(start.level, goal)) * 100).toFixed(2)}%`],
                  ...(used || personalUsed ? ([["이벤트 아이템 사용 후", levelText(simStart!)]] as [string, string][]) : []),
                  ...(hunt && hunt.perHour > 0 ? ([["사냥만 하면", duration(remain / hunt.perHour)]] as [string, string][]) : []),
                ]}
              />
              {sim && !sim.reached && <p className="text-sm text-warning">사냥·컨텐츠로는 10년 안에 닿지 않아요..</p>}
              {sim?.reached && (
                <>
                  <div className="max-h-80 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>레벨업</TableHead>
                          <TableHead className="text-right">며칠째</TableHead>
                          <TableHead className="text-right"><T w="날짜" /></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sim.ups
                          .filter((u) => u.level <= goal)
                          .map((u) => (
                            <TableRow key={u.level}>
                              <TableCell className="tabular-nums">Lv.{u.level}</TableCell>
                              <TableCell className="text-right tabular-nums">{dayText(u.day)}</TableCell>
                              <TableCell className="text-right whitespace-nowrap tabular-nums">{formatDay(u.date)}</TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                  {daily && weekly && (
                    <div className="flex flex-col gap-inline">
                      <Button variant="ghost" size="sm" aria-expanded={moreOpen} className="self-start" onClick={() => setMoreOpen((o) => !o)}>
                        <ChevronRight className={cn("transition-transform motion-reduce:transition-none", moreOpen && "rotate-90")} />
                        하루·한 주 경험치
                      </Button>
                      {moreOpen && (
                        <Rows
                          rows={(
                            [
                              ["사냥 (하루)", daily.hunt],
                              ["부스터 (하루)", daily.booster],
                              ["몬스터파크 (하루)", daily.monsterPark],
                              ["일일 퀘스트 (하루)", daily.quests],
                              ["트레저 헌터 (하루)", daily.treasure],
                              ["하루 합계", daily.hunt + daily.booster + daily.monsterPark + daily.quests + daily.treasure],
                              ["익스트림 몬파 (주)", weekly.extremePark],
                              ["에픽 던전 (주)", weekly.epic],
                              ["잠수맵 (주)", weekly.afk],
                              ["한 주 합계", weekly.extremePark + weekly.epic + weekly.afk],
                            ] as [string, number][]
                          )
                            .filter(([, v]) => v > 0)
                            .map(([k, v]) => [k, formatKo(v)])}
                        />
                      )}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </Block>
      </div>
      <LevelTable start={start} />
    </div>
  );
}
