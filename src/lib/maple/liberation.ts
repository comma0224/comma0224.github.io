// 제네시스 해방·데스티니 초월 — 주간 보스로 재화(어둠의 흔적·대적자의 결의)를 모아 단계별 퀘스트를 깨는 주차 계산
import { DAY } from "./day";

// 출처: 나무위키 "제네시스 무기"·"데스티니 무기" (2026-10 확인)

export interface LiberationBoss {
  name: string;
  monthly?: boolean;
  /** 난이도 → 1회 획득량 (파티면 인원수로 나누고 버림) */
  levels: Record<string, number>;
}

export interface LiberationConfig {
  storeKey: string;
  unit: string; // "어둠의 흔적"
  max: number; // 최대 보유량 — 넘치면 사라짐
  stages: { name: string; need: number }[];
  bosses: LiberationBoss[];
  pass?: { label: string; multiplier: number };
}

export interface Pick {
  difficulty: string;
  party: number;
}

interface SimInput {
  stage: number; // 지금 진행 중인 단계 (0 부터, stages.length = 완료)
  have: number;
  picks: Record<string, Pick>;
  pass: boolean;
  clearedThisWeek: boolean;
  /** 이번 주 목요일 0시 (UTC 자정 기준 날짜값) */
  weekStart: number;
}

interface SimResult {
  weekly: number; // 한 주 획득량 (월간 제외)
  monthly: number;
  done: { stage: number; week: number; date: number }[]; // 단계별 완료 주차
  finished: boolean;
}

const MAX_WEEKS = 520;

export function gainOf(boss: LiberationBoss, pick: Pick | undefined, multiplier: number) {
  const base = pick ? boss.levels[pick.difficulty] : undefined;
  return base ? Math.floor(base / pick!.party) * multiplier : 0;
}

export function simulate(config: LiberationConfig, input: SimInput): SimResult {
  const multiplier = input.pass && config.pass ? config.pass.multiplier : 1;
  const gains = config.bosses.map((b) => ({ monthly: !!b.monthly, gain: gainOf(b, input.picks[b.name], multiplier) })).filter((g) => g.gain > 0);
  const weekly = gains.filter((g) => !g.monthly).reduce((s, g) => s + g.gain, 0);
  const monthly = gains.filter((g) => g.monthly).reduce((s, g) => s + g.gain, 0);

  let stage = input.stage;
  let have = Math.min(config.max, input.have);
  const done: SimResult["done"] = [];
  const consume = (week: number, date: number) => {
    while (stage < config.stages.length && have >= config.stages[stage].need) {
      have -= config.stages[stage].need;
      done.push({ stage, week, date });
      stage++;
    }
  };
  consume(0, input.weekStart);
  // 월간 보스는 달마다 한 번 — 그 주의 마지막 날이 속한 달로 셈
  const monthOf = (date: number) => new Date(date + 6 * DAY).getUTCMonth();
  let lastMonth = input.clearedThisWeek ? monthOf(input.weekStart) : -1;

  for (let w = 0; w < MAX_WEEKS && stage < config.stages.length; w++) {
    if (w === 0 && input.clearedThisWeek) continue;
    const date = input.weekStart + w * 7 * DAY;
    const month = monthOf(date);
    // 보스를 하나씩 잡으면서 바로 퀘스트를 깸 (최대 보유량을 넘는 손실 최소화)
    for (const g of gains) {
      if (g.monthly && month === lastMonth) continue;
      have = Math.min(config.max, have + g.gain);
      consume(w, date);
    }
    if (gains.some((g) => g.monthly)) lastMonth = month;
  }
  return { weekly, monthly, done, finished: stage >= config.stages.length };
}

// 계산기 설정 — 화면 maple-genesis·maple-destiny
// 나무위키 "제네시스 무기" (2026-10 확인) — 퀘스트 8단계, 어둠의 흔적 최대 3,000
export const GENESIS: LiberationConfig = {
  storeKey: "maple-genesis:state",
  unit: "어둠의 흔적",
  max: 3000,
  pass: { label: "제네시스 패스 (흔적 3배)", multiplier: 3 },
  stages: [
    { name: "반 레온", need: 500 },
    { name: "아카이럼", need: 500 },
    { name: "매그너스", need: 500 },
    { name: "스우", need: 1000 },
    { name: "데미안", need: 1000 },
    { name: "윌", need: 1000 },
    { name: "루시드", need: 1000 },
    { name: "진 힐라", need: 1000 },
  ],
  bosses: [
    { name: "검은 마법사", monthly: true, levels: { 하드: 600, 익스트림: 600 } },
    { name: "진 힐라", levels: { 노멀: 45, 하드: 90 } },
    { name: "듄켈", levels: { 노멀: 25, 하드: 75 } },
    { name: "더스크", levels: { 노멀: 20, 카오스: 65 } },
    { name: "윌", levels: { 이지: 15, 노멀: 25, 하드: 75 } },
    { name: "루시드", levels: { 이지: 15, 노멀: 20, 하드: 65 } },
    { name: "데미안", levels: { 노멀: 10, 하드: 50 } },
    { name: "스우", levels: { 노멀: 10, 하드: 50, 익스트림: 50 } },
  ],
};

// 나무위키 "데스티니 무기" (2026-10 확인) — 1차 초월 3단계 + 2차 초월 3단계, 대적자의 결의 최대 15,000
export const DESTINY: LiberationConfig = {
  storeKey: "maple-destiny:state",
  unit: "대적자의 결의",
  max: 15000,
  stages: [
    { name: "선택받은 세렌", need: 2000 },
    { name: "감시자 칼로스", need: 2500 },
    { name: "카링", need: 3000 },
    { name: "최초의 대적자", need: 10000 },
    { name: "림보", need: 12500 },
    { name: "발드릭스", need: 15000 },
  ],
  bosses: [
    { name: "유피테르", levels: { 노멀: 160, 하드: 500 } },
    { name: "발드릭스", levels: { 노멀: 150, 하드: 450 } },
    { name: "림보", levels: { 노멀: 120, 하드: 360 } },
    { name: "벨로나", levels: { 이지: 8, 노멀: 100, 하드: 420 } },
    { name: "찬란한 흉성", levels: { 노멀: 20, 하드: 380 } },
    { name: "카링", levels: { 노멀: 20, 하드: 160, 익스트림: 1200 } },
    { name: "최초의 대적자", levels: { 노멀: 20, 하드: 120, 익스트림: 500 } },
    { name: "감시자 칼로스", levels: { 노멀: 10, 카오스: 70, 익스트림: 400 } },
    { name: "선택받은 세렌", levels: { 하드: 6, 익스트림: 80 } },
  ],
};

