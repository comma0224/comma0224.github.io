// 보스 결정석(강렬한 힘의 결정) 가격 표 — 메이플 워치 보스 판 기록·메이플 로그·메이플 서치 보스 탭·메이플 플랜이 같이 쓴다
// 가격 기준일 2026-10-01(나무위키, 림보·발드릭스 익스트림은 사용자 확인 10-22) — 패치로 값이 바뀌면 여기만 고친다
// kind: 일간·주간·월간 보스. 일간 난이도는 메이플 로그에 남기지 않는다(주간 결정석만 — 옛 사이트 사용자 10-26)

export type BossKind = "daily" | "weekly" | "monthly";
export type BossLevel = {
  difficulty: string;
  kind: BossKind;
  price: number;
};
export const DIFFICULTIES = ["이지", "노멀", "하드", "카오스", "익스트림"];

// 보스마다 난이도 목록(낮은 난이도부터)
export const BOSSES: { name: string; levels: BossLevel[] }[] = [
  {
    name: "자쿰",
    levels: [
      { difficulty: "이지", kind: "daily", price: 114_000 },
      { difficulty: "노멀", kind: "daily", price: 349_000 },
      { difficulty: "카오스", kind: "weekly", price: 4_040_000 },
    ],
  },
  {
    name: "파풀라투스",
    levels: [
      { difficulty: "이지", kind: "daily", price: 390_000 },
      { difficulty: "노멀", kind: "daily", price: 1_200_000 },
      { difficulty: "카오스", kind: "weekly", price: 6_550_000 },
    ],
  },
  {
    name: "매그너스",
    levels: [
      { difficulty: "이지", kind: "daily", price: 411_000 },
      { difficulty: "노멀", kind: "daily", price: 1_160_000 },
      { difficulty: "하드", kind: "weekly", price: 4_280_000 },
    ],
  },
  {
    name: "힐라",
    levels: [
      { difficulty: "노멀", kind: "daily", price: 455_000 },
      { difficulty: "하드", kind: "daily", price: 1_280_000 },
    ],
  },
  {
    name: "혼테일",
    levels: [
      { difficulty: "이지", kind: "daily", price: 502_000 },
      { difficulty: "노멀", kind: "daily", price: 576_000 },
      { difficulty: "카오스", kind: "daily", price: 770_000 },
    ],
  },
  {
    name: "블러디퀸",
    levels: [
      { difficulty: "노멀", kind: "daily", price: 551_000 },
      { difficulty: "카오스", kind: "weekly", price: 4_070_000 },
    ],
  },
  {
    name: "반반",
    levels: [
      { difficulty: "노멀", kind: "daily", price: 551_000 },
      { difficulty: "카오스", kind: "weekly", price: 4_070_000 },
    ],
  },
  {
    name: "피에르",
    levels: [
      { difficulty: "노멀", kind: "daily", price: 551_000 },
      { difficulty: "카오스", kind: "weekly", price: 4_080_000 },
    ],
  },
  {
    name: "벨룸",
    levels: [
      { difficulty: "노멀", kind: "daily", price: 551_000 },
      { difficulty: "카오스", kind: "weekly", price: 4_640_000 },
    ],
  },
  {
    name: "반 레온",
    levels: [
      { difficulty: "이지", kind: "daily", price: 602_000 },
      { difficulty: "노멀", kind: "daily", price: 830_000 },
      { difficulty: "하드", kind: "daily", price: 1_070_000 },
    ],
  },
  {
    name: "아카이럼",
    levels: [
      { difficulty: "이지", kind: "daily", price: 656_000 },
      { difficulty: "노멀", kind: "daily", price: 1_110_000 },
    ],
  },
  {
    name: "카웅",
    levels: [{ difficulty: "노멀", kind: "daily", price: 712_000 }],
  },
  {
    name: "핑크빈",
    levels: [
      { difficulty: "노멀", kind: "daily", price: 799_000 },
      { difficulty: "카오스", kind: "daily", price: 1_320_000 },
    ],
  },
  {
    name: "시그너스",
    levels: [{ difficulty: "노멀", kind: "daily", price: 1_360_000 }],
  },
  {
    name: "스우",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 8_350_000 },
      { difficulty: "하드", kind: "weekly", price: 48_900_000 },
      { difficulty: "익스트림", kind: "weekly", price: 545_000_000 },
    ],
  },
  {
    name: "데미안",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 8_750_000 },
      { difficulty: "하드", kind: "weekly", price: 46_400_000 },
    ],
  },
  {
    name: "가디언 엔젤 슬라임",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 12_700_000 },
      { difficulty: "카오스", kind: "weekly", price: 71_300_000 },
    ],
  },
  {
    name: "루시드",
    levels: [
      { difficulty: "이지", kind: "weekly", price: 14_900_000 },
      { difficulty: "노멀", kind: "weekly", price: 17_800_000 },
      { difficulty: "하드", kind: "weekly", price: 59_700_000 },
    ],
  },
  {
    name: "윌",
    levels: [
      { difficulty: "이지", kind: "weekly", price: 16_100_000 },
      { difficulty: "노멀", kind: "weekly", price: 20_500_000 },
      { difficulty: "하드", kind: "weekly", price: 73_200_000 },
    ],
  },
  {
    name: "더스크",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 22_000_000 },
      { difficulty: "카오스", kind: "weekly", price: 66_300_000 },
    ],
  },
  {
    name: "듄켈",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 23_700_000 },
      { difficulty: "하드", kind: "weekly", price: 89_600_000 },
    ],
  },
  {
    name: "진 힐라",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 67_600_000 },
      { difficulty: "하드", kind: "weekly", price: 100_000_000 },
    ],
  },
  {
    name: "선택받은 세렌",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 167_000_000 },
      { difficulty: "하드", kind: "weekly", price: 302_000_000 },
      { difficulty: "익스트림", kind: "weekly", price: 1_840_000_000 },
    ],
  },
  {
    name: "감시자 칼로스",
    levels: [
      { difficulty: "이지", kind: "weekly", price: 238_000_000 },
      { difficulty: "노멀", kind: "weekly", price: 479_000_000 },
      { difficulty: "카오스", kind: "weekly", price: 1_230_000_000 },
      { difficulty: "익스트림", kind: "weekly", price: 4_104_000_000 },
    ],
  },
  {
    name: "최초의 대적자",
    levels: [
      { difficulty: "이지", kind: "weekly", price: 261_000_000 },
      { difficulty: "노멀", kind: "weekly", price: 532_000_000 },
      { difficulty: "하드", kind: "weekly", price: 1_390_000_000 },
      { difficulty: "익스트림", kind: "weekly", price: 4_712_000_000 },
    ],
  },
  {
    name: "카링",
    levels: [
      { difficulty: "이지", kind: "weekly", price: 320_000_000 },
      { difficulty: "노멀", kind: "weekly", price: 593_000_000 },
      { difficulty: "하드", kind: "weekly", price: 1_560_000_000 },
      { difficulty: "익스트림", kind: "weekly", price: 4_845_000_000 },
    ],
  },
  {
    name: "벨로나",
    levels: [
      { difficulty: "이지", kind: "weekly", price: 396_000_000 },
      { difficulty: "노멀", kind: "weekly", price: 824_000_000 },
      { difficulty: "하드", kind: "weekly", price: 2_950_000_000 },
    ],
  },
  {
    name: "찬란한 흉성",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 576_000_000 },
      { difficulty: "하드", kind: "weekly", price: 2_678_000_000 },
    ],
  },
  {
    name: "림보",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 995_000_000 },
      { difficulty: "하드", kind: "weekly", price: 2_385_000_000 },
      { difficulty: "익스트림", kind: "weekly", price: 7_500_000_000 },
    ],
  },
  {
    name: "발드릭스",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 1_320_000_000 },
      { difficulty: "하드", kind: "weekly", price: 3_078_000_000 },
      { difficulty: "익스트림", kind: "weekly", price: 9_600_000_000 },
    ],
  },
  {
    name: "유피테르",
    levels: [
      { difficulty: "노멀", kind: "weekly", price: 1_560_000_000 },
      { difficulty: "하드", kind: "weekly", price: 5_387_000_000 },
    ],
  },
  {
    name: "검은 마법사",
    levels: [
      { difficulty: "하드", kind: "monthly", price: 465_000_000 },
      { difficulty: "익스트림", kind: "monthly", price: 5_680_000_000 },
    ],
  },
];

export const levelsOf = (boss: string) => BOSSES.find((b) => b.name === boss)?.levels ?? [];

/** 보스 얼굴 그림(게임 보스 체력바 얼굴 64px — public/maple/bosses/) — 표에 없는 이름이면 null */
export const bossImage = (name: string) => (BOSSES.some((b) => b.name === name) ? `/maple/bosses/${encodeURIComponent(name)}.webp` : null);
