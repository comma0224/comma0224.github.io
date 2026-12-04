// 종합 레벨업 시뮬레이션 — 날마다 그 날 레벨 기준으로 컨텐츠 경험치를 더함
import { CONTENT, DAILY_QUESTS, MVP_RESORT_TICK, PERSONAL_COUPON, type PctTable, VIP_SAUNA_TICK } from "@/lib/maple/content";
import { DAY } from "@/lib/maple/day";
import { addExp, type LevelState } from "@/lib/maple/exp";
import { MAX_LEVEL, needOf } from "@/lib/maple/exp-table";
import { hoursToMesoCap } from "@/lib/maple/meso";
import { bestGapMap, gapMap, type HuntGap, type HuntMap, KILLS_PER_MOB, mapPerHour, perKill } from "@/lib/maple/monsters";

const MAX_DAYS = 3650;
const HUNT_STEP = 0.5; // 사냥터를 다시 고르는 간격 (시간)

export type EpicId = "" | "auto" | "highMountain" | "anglerCompany" | "nightmareParadise" | "aurumRegis";
type EpicDungeon = Exclude<EpicId, "" | "auto">;
/** 에픽 던전 입장 레벨 — 자동이면 그 주 레벨로 갈 수 있는 가장 높은 던전 */
export const EPIC_MIN: Record<EpicDungeon, number> = { highMountain: 260, anglerCompany: 270, nightmareParadise: 280, aurumRegis: 290 };
export function epicAt(p: Pick<Plan, "epic">, level: number): EpicDungeon | null {
  if (!p.epic) return null;
  if (p.epic !== "auto") return p.epic;
  const open = (Object.keys(EPIC_MIN) as EpicDungeon[]).filter((id) => level >= EPIC_MIN[id]);
  return open.at(-1) ?? null;
}
export type Grade = 0 | 1 | 2 | 3; // 레어·에픽·유니크·레전드리 (경험치 ×1·2·4·8)

export interface Plan {
  monsterPark: number; // 하루 판 수 (0~7)
  parkBonus: number; // 몬스터파크 퇴장 경험치 증가 % (이벤트 스킬)
  quests: string[]; // 하는 일일 퀘스트 지역 (들어갈 수 있는 레벨부터 더함)
  grandisBonus: number; // 그란디스 일일 퀘스트 경험치 증가 % (이벤트 스킬)
  goldBoxes: number; // 하루 트레저 헌터 골드 박스 수
  goldGrade: Grade;
  diamondBoxes: number;
  diamondGrade: Grade;
  mvpGrade: number; // MVP 등급 (MVP_GRADES 번호) — 고르면 리조트 주간 시간을 채움
  mvpWeekHours: number; // MVP 리조트 한 주 시간
  vipWeekHours: number; // VIP 사우나 한 주 시간
  huntHours: number; // 하루 사냥 시간
  /** 하루 사냥량 — "hours" 시간 입력 · "meso" 메소 획득 제한까지(그날 레벨의 사냥터에서 상한 ÷ 시간당 기본 메소, 2026-10-31 사용자) */
  huntMode?: "hours" | "meso";
  huntBonus: number; // 추가 경험치 % (스탯창 "추가 경험치 획득", 0 = 없음)
  huntGap: HuntGap; // 사냥 기준 — 캐릭터보다 0·4·9 레벨 낮은 몬스터
  runeLink: 0 | 1 | 2 | 3; // 에반 링크(룬 퍼시스턴스) 레벨 — 룬 버프 시간 +30·50·70%
  boosters: number; // 하루 VIP·HEXA 부스터 개수 (룬 버프 중에 씀)
  extremePark: boolean;
  extremeBonus: number; // 익몬 추가 경험치 %
  epic: EpicId;
  epicTier: 0 | 1 | 2; // 기본 ×1, 1단계 ×5, 2단계 ×9
  weeklyDoneThisWeek: boolean;
  /** 체크한 주(그 주 목요일 날짜값) — 주가 바뀌면 체크는 저절로 풀림 */
  weeklyDoneOn?: number;
}

export const EPIC_TIER_MULTIPLIER = [1, 5, 9];

/** 표에서 그 레벨 값 (표 범위 밖이면 0) */
function pctAt(t: PctTable, level: number) {
  const v = t.values[level - t.from];
  return v === undefined ? 0 : (v / 100) * needOf(level);
}
const tickAt = (t: { from: number; values: number[] }, level: number) => t.values[level - t.from] ?? 0;

// 룬 — 해방하면 3분 동안 추가 경험치 +100%p, 다음 해방까지 15분 (나무위키 "룬", 2026-10-11 확인)
export const RUNE_SECONDS = 180;
export const RUNE_COOLDOWN = 900;
export const RUNE_LINK = [0, 30, 50, 70]; // 에반 링크 레벨별 룬 버프 시간 증가 %
// 부스터 — VIP·HEXA 부스터 1개 = 100초 동안 10마리 × 19번, 몬스터 경험치 10배 (나무위키 "부스터")
export const BOOSTER_MOBS = 190;
export const BOOSTER_RATE = 10;

/** 사냥 시간 중 룬 버프가 켜진 비율 (0~1) */
// 룬은 늘 해방 (안 하면 경험치를 얻지 못함)
export const runeUptime = (p: Plan) => Math.min(1, (RUNE_SECONDS * (1 + RUNE_LINK[p.runeLink] / 100)) / RUNE_COOLDOWN);

export interface Hunt {
  map: HuntMap | null;
  kills: number; // 1시간 처치 수 (처치율 반영)
  base: number; // 시간당 경험치 (추가 경험치 없음, 레벨 차이 배율 포함)
  rune: number; // 룬으로 평균 더해지는 추가 경험치 % (버프 +100% × 켜진 비율)
  perHour: number; // 추가 경험치·룬까지
  booster: number; // 부스터 1개 경험치 (룬 버프 중)
  boosterNoRune: number; // 룬 없이 쓴 부스터 1개
}

/** 캐릭터 레벨에서 1시간 사냥 경험치 — 맵 마릿수 × 480젠(7.5초마다) × 처치율 × 몬스터 경험치 × 레벨 차이 배율 × (1 + 추가 경험치 + 룬) */
export function huntAt(p: Plan, level: number): Hunt {
  // 맵은 그 레벨대 가장 좋은 사냥터, 처치율 100% (나오는 대로 모두 잡음)
  const map = bestGapMap(level, p.huntGap) ?? gapMap(level, p.huntGap, 40);
  const rate = 1;
  const base = map ? mapPerHour(map, level) * rate : 0;
  const rune = runeUptime(p) * 100;
  const each = map ? BOOSTER_MOBS * BOOSTER_RATE * perKill(map, level) : 0;
  return {
    map,
    kills: map ? Math.round(map.mobs * KILLS_PER_MOB * rate) : 0,
    base,
    rune,
    perHour: base * (1 + (p.huntBonus + rune) / 100),
    booster: each * (1 + (p.huntBonus + 100) / 100),
    boosterNoRune: each * (1 + p.huntBonus / 100),
  };
}

/** 그 레벨에서 하루 사냥 시간 — 메소 제한까지면 그 레벨 사냥터에서 상한까지 걸리는 시간 */
export function huntHoursAt(p: Plan, level: number) {
  if (p.huntMode !== "meso") return p.huntHours;
  const h = huntAt(p, level);
  return h.map ? hoursToMesoCap(level, h.map) : 0;
}

/** 하루 부스터 경험치 — 룬 해방 횟수(사냥 시간 ÷ 15분)만큼은 룬 버프 중, 넘는 개수는 룬 없이 */
export function boosterDay(p: Plan, h: Hunt, hours = p.huntHours) {
  const n = Math.max(0, Math.floor(p.boosters));
  const runes = Math.ceil((hours * 3600) / RUNE_COOLDOWN);
  const withRune = Math.min(n, runes);
  return withRune * h.booster + (n - withRune) * h.boosterNoRune;
}

/** 그 레벨에서 하는 일일 퀘스트 경험치 합 — 그란디스만 이벤트 보너스 */
export function questsAt(p: Pick<Plan, "quests" | "grandisBonus">, level: number) {
  return DAILY_QUESTS.reduce((s, q) => (level >= q.from && p.quests.includes(q.id) ? s + q.exp * (q.area === "grandis" ? 1 + p.grandisBonus / 100 : 1) : s), 0);
}

/** 퍼스널 EXP 교환권 n개를 지금 쓰면 — 1개마다 그때 레벨 값 */
export function applyPersonal(state: LevelState, n: number) {
  let s = state;
  let total = 0;
  for (let i = 0; i < n && s.level < MAX_LEVEL; i++) {
    const gain = tickAt(PERSONAL_COUPON, s.level);
    if (!gain) break;
    total += gain;
    s = addExp(s, gain);
  }
  return { state: s, total };
}

export interface DayParts {
  monsterPark: number;
  quests: number;
  treasure: number;
  hunt: number;
  booster: number;
}

/** 그 레벨에서 하루 경험치 (일요일이면 몬파 1.5배) */
export function dailyParts(p: Plan, level: number, sunday: boolean): DayParts {
  const grade = (g: Grade) => 2 ** g;
  const hunt = huntAt(p, level);
  return {
    monsterPark: pctAt(CONTENT.monsterPark, level) * p.monsterPark * (sunday ? 1.5 : 1) * (1 + p.parkBonus / 100),
    quests: questsAt(p, level),
    treasure: pctAt(CONTENT.treasureGoldRare, level) * p.goldBoxes * grade(p.goldGrade) + pctAt(CONTENT.treasureDiamondRare, level) * p.diamondBoxes * grade(p.diamondGrade),
    hunt: hunt.perHour * huntHoursAt(p, level),
    booster: boosterDay(p, hunt, huntHoursAt(p, level)),
  };
}

export interface WeekParts {
  extremePark: number;
  epic: number;
  afk: number;
}

export function weeklyParts(p: Plan, level: number): WeekParts {
  return {
    extremePark: p.extremePark ? pctAt(CONTENT.extremeMonsterPark, level) * (1 + p.extremeBonus / 100) : 0,
    epic: (() => {
      const id = epicAt(p, level);
      return id ? pctAt(CONTENT[id], level) * EPIC_TIER_MULTIPLIER[p.epicTier] : 0;
    })(),
    afk: (tickAt(MVP_RESORT_TICK, level) * p.mvpWeekHours + tickAt(VIP_SAUNA_TICK, level) * p.vipWeekHours) * 720,
  };
}

const sum = (o: object) => Object.values(o).reduce((s: number, v: number) => s + v, 0);

interface SimPoint {
  day: number;
  date: number;
  state: LevelState;
}

/** 레벨에 닿은 날 */
interface LevelUp {
  level: number;
  day: number;
  date: number;
}

/**
 * today = 오늘 UTC 자정 값. 목표 레벨 0% 에 닿는 날까지 (최대 10년).
 * 하루 순서: (목요일이면) 주간 컨텐츠 → 사냥(30분마다 그때 레벨 사냥터) → 부스터·몬파·트레저 → 일일 퀘스트 — 그날 레벨업해서 새 지역이 열리면 그 지역 일일 퀘스트도 그날 함
 */
export function simulateLevel(p: Plan, start: LevelState, target: number, today: number) {
  let state = start;
  const weeks: SimPoint[] = [{ day: 0, date: today, state }];
  const ups: LevelUp[] = [];
  const add = (gain: number, d: number, date: number) => {
    const before = state.level;
    state = addExp(state, gain);
    for (let l = before + 1; l <= state.level; l++) ups.push({ level: l, day: d, date });
  };
  for (let d = 0; d < MAX_DAYS; d++) {
    const date = today + d * DAY;
    const weekday = new Date(date).getUTCDay();
    if (d === 0 && sum(dailyParts(p, state.level, weekday === 0)) + sum(weeklyParts(p, state.level)) <= 0) return { reached: null, weeks, ups };
    if ((d === 0 && !p.weeklyDoneThisWeek) || (d > 0 && weekday === 4)) add(sum(weeklyParts(p, state.level)), d, date);
    // 사냥 — 30분마다 그때 레벨의 사냥터로 다시 (레벨업하면 다음 30분부터 새 사냥터), 부스터는 사냥 끝 레벨로
    for (let left = huntHoursAt(p, state.level); left > 1e-9 && state.level < MAX_LEVEL; left -= HUNT_STEP) {
      add(huntAt(p, state.level).perHour * Math.min(HUNT_STEP, left), d, date);
    }
    const parts = dailyParts(p, state.level, weekday === 0);
    add(parts.booster + parts.monsterPark + parts.treasure, d, date);
    // 일일 퀘스트 — 하면서 레벨이 올라 새 지역이 열리면 그것도
    const done = new Set<string>();
    for (;;) {
      const next = DAILY_QUESTS.find((q) => p.quests.includes(q.id) && !done.has(q.id) && state.level >= q.from);
      if (!next || state.level >= MAX_LEVEL) break;
      done.add(next.id);
      add(next.exp * (next.area === "grandis" ? 1 + p.grandisBonus / 100 : 1), d, date);
    }
    if ((d + 1) % 7 === 0) weeks.push({ day: d + 1, date: date + DAY, state });
    if (state.level >= target || state.level >= MAX_LEVEL) return { reached: { day: d, date, state }, weeks, ups };
  }
  return { reached: null, weeks, ups };
}
