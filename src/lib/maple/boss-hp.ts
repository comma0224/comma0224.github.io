// 보스 체력·레벨·방어율 — 나무위키 보스 문서(2026-10-26 조회, 페이즈 합계). 게임 자료(maple-wz)의 maxHP 는 21억에서 잘려 있어 체력은 쓸 수 없음 — 레벨·방어율은 자료와 같음(칼로스·대적자·카링 확인)
// 패치로 체력이 바뀌면 이 표만 고친다. 표에 없는 보스(옛 보스)는 화면에서 "-"
export interface BossHp {
  name: string;
  difficulty: string;
  level: number;
  hp: number;
  def: number; // 방어율 %
  /** 제약이 있는 따로 모드(2026-10-31 사용자 — 스위치로 보스 목록에 더함): 데스티니 무기 초월 퀘스트 · 유니온 챔피언 평가전 */
  mode?: "destiny" | "champion";
  /** 따로 모드 보스의 실제 난이도(카드 띠 — 하드·카오스·노멀, 2026-10-31 사용자 "각 난이도에 맞게") */
  base?: string;
  /** 그 보스에서 내 데미지에 곱하는 값 — 챔피언 "최종 데미지 30% 감소" 0.7 · 보스 안 플레이어 딜 증가 규칙(대적자 질서의 힘 1.2·흉성 환영 간파 1.3, 아래 ORDER·STAR). 데스티니 최종뎀 증감은 체력에 이미 들어 있음 */
  dmgMul?: number;
  /** 제약 조건 글(마우스 설명) */
  note?: string;
}

const 조 = 1e12;
const 경 = 1e16;

// 보스 안 플레이어 딜 증가 규칙(2026-10-31 사용자 "조사해서 넣어" — 나무위키 보스 문서 2026-10-29 판, 수치가 적힌 것만. 벨로나는 플레이어 딜 증가 규칙 없음, 카링 3페이즈 4개체 동시 전투는 구역이 나뉘어 수치로 못 넣음)
// 대적자: 질서의 힘 5단계(800 이상)에서 최종 데미지 +20% — 입장 시 0%, 패링 성공마다 오름(이지 3회·노멀 이상 4회면 5단계), 힘의 순환 2분 18초마다 초기화(4단계 이상이면 유지) → 유지하는 것으로 보고 ×1.2(최대치)
// 흉성: 환영 간파로 받는 최종 데미지 보정 115%/130% — 공략은 130% 유지가 기준(현혹 맵으로 쫓겨나면 사라짐) → ×1.3
const ORDER = "질서의 힘 5단계 유지 가정 — 최종 데미지 +20%(입장 0%, 패링으로 오름, 2분 18초 힘의 순환은 4단계 이상이면 유지)";
// 계산엔 안 넣고 마우스 설명에만 적는 보스별 특수 사항(2026-10-31 사용자 "마우스 오버했을 때 보스별 특수한 거는 적어 두자")
// 카링 체력 = 1페이즈 흉수 3마리 + 2페이즈 카링 + 3페이즈 폭주한 카링(2026-10-31 사용자 — 흉수는 혼자 하나씩 다 잡아야 하고, 3페이즈 사흉 3마리는 카링과 같은 맵에서 광역기에 같이 맞아 뺌): 이지 531.085 → 341.4조 · 노멀 2254.1 → 1442조 · 하드 6873.3 → 4001.4조 · 익스 2.87경 → 2.13경(나무위키 페이즈 체력)
const KARING = "체력 = 1페이즈 흉수 3마리 + 2페이즈 카링 + 3페이즈 폭주한 카링 — 3페이즈 사흉 3마리(카링과 4개체 동시 전투, 광역기에 같이 맞음)는 뺌 · 흑운 피격 시 10초 최종 데미지 −10%(익스트림 −20%)";
// 벨로나(2026-10-31 사용자 "특정 패턴에 들어가면 자해하는 딜이 있을 것" → 나무위키 보스 몬스터·공격 패턴 문서 2026-10-29 판): 인세인 모드(게이지 1000에 진입, 약 31초) 중 벨로나가 받는 최종 데미지 +30%, 1페이즈 인세인 3번·2페이즈 2번 뒤 광폭화 — 해제될 때까지 +30% 유지 → 유지로 보고 ×1.3. 자해(인세인·광폭화 중 패턴마다 최대 체력의 0.12~0.78%, 1페 광폭화 0.416%·2페 0.276%, 피격 시 회복)는 패턴 빈도에 달려 계산에 안 넣음
const BELLONA = "인세인 모드·광폭화 중 받는 최종 데미지 +30%(광폭화 유지 가정 ×1.3) · 자해: 인세인·광폭화 중 패턴마다 최대 체력의 0.12~0.78% 스스로 감소, 피격 시 회복(계산에 안 넣음) · 2페이즈 광기의 벨로나 체력 약 1.5배 · 핀볼·텔레포트 중 피격 판정 없음";
// 세렌 2페이즈 여명 보호막(2026-10-31 사용자 "베리어 생기는 것도 적용된 거야?" → 나무위키 세렌·공격 패턴 문서): 한 바퀴 7분(정오 120·석양 130·자정 40·여명 130초), 여명 시작 즉시 최대 체력 10% 보호막 + 자연 회복(15초당 노멀 0.36%·하드 0.45% → 130초에 3.1%·3.9%, 피격 시 조금 더) — 남은 보호막은 여명이 끝날 때 체력으로 돌아옴(30% + 보호막 15% → 45%) → 여명 한 번 = 2페이즈 체력 +13.1%(노멀)·+13.9%(하드). 20분 전투(보스컷)면 2페이즈 약 15분 = 여명 2번 → 2페이즈 체력 × (1 + 2 × 0.131 / 0.139). 익스트림 초당 값은 문서에 "?%" 라 하드 값. 데스티니 세렌(나무위키 실질 체력 2415조)은 여명 포함 여부를 몰라 그대로
const SEREN = "2페이즈 정오·석양·자정·여명(7분 한 바퀴, 체력 공유) · 여명마다 보호막 10% + 자연 회복(남은 보호막은 체력으로 돌아옴) = 2페이즈 체력 +13~14%, 20분 전투 여명 2번으로 넣음 · 자정 게이지 0이면 실패";
const STAR = "환영 간파 최종 데미지 130% 유지 가정(현혹 맵으로 쫓겨나면 사라짐)";
export const BOSS_HP: BossHp[] = [
  // 하위 주간 보스(2026-10-27 사용자 "하위 주간 보스들은 체력 못 찾은 거야?") — 체력 나무위키 "보스 몬스터/체력 순위" 값 목록(2026-10-26 수정판), 레벨·방어율은 게임 자료 본체(maple-wz Mob)
  { name: "자쿰", difficulty: "카오스", level: 180, hp: 567e8, def: 100 },
  { name: "파풀라투스", difficulty: "카오스", level: 190, hp: 3462.48e8, def: 250 },
  { name: "매그너스", difficulty: "하드", level: 190, hp: 819.6e8, def: 120 },
  { name: "벨룸", difficulty: "카오스", level: 190, hp: 2000e8, def: 200 },
  { name: "피에르", difficulty: "카오스", level: 190, hp: 1120e8, def: 80 }, // 800억 + 분열 240억(1회) + 부활 80억
  { name: "반반", difficulty: "카오스", level: 190, hp: 1000e8, def: 100 },
  { name: "블러디퀸", difficulty: "카오스", level: 190, hp: 1400e8, def: 120 },
  { name: "스우", difficulty: "노멀", level: 210, hp: 1.0737 * 조, def: 300 },
  { name: "스우", difficulty: "하드", level: 210, hp: 22.8 * 조, def: 300 },
  { name: "스우", difficulty: "익스트림", level: 285, hp: 1227.2 * 조, def: 380 },
  { name: "데미안", difficulty: "노멀", level: 210, hp: 0.822 * 조, def: 300 },
  { name: "데미안", difficulty: "하드", level: 210, hp: 24.66 * 조, def: 300 },
  { name: "가디언 엔젤 슬라임", difficulty: "노멀", level: 220, hp: 3.43 * 조, def: 300 },
  { name: "가디언 엔젤 슬라임", difficulty: "카오스", level: 250, hp: 61.74 * 조, def: 300 },
  { name: "루시드", difficulty: "이지", level: 230, hp: 8.22 * 조, def: 300 },
  { name: "루시드", difficulty: "노멀", level: 230, hp: 16.44 * 조, def: 300 },
  { name: "루시드", difficulty: "하드", level: 230, hp: 87.732 * 조, def: 300 },
  { name: "윌", difficulty: "이지", level: 235, hp: 11.2728 * 조, def: 300 },
  { name: "윌", difficulty: "노멀", level: 250, hp: 16.9092 * 조, def: 300 },
  { name: "윌", difficulty: "하드", level: 250, hp: 84.546 * 조, def: 300 },
  { name: "더스크", difficulty: "노멀", level: 255, hp: 17.197 * 조, def: 300 },
  { name: "더스크", difficulty: "카오스", level: 255, hp: 86 * 조, def: 300 },
  { name: "듄켈", difficulty: "노멀", level: 265, hp: 17.8 * 조, def: 300 },
  { name: "듄켈", difficulty: "하드", level: 265, hp: 108.2 * 조, def: 300 },
  { name: "진 힐라", difficulty: "노멀", level: 250, hp: 61.2255 * 조, def: 300 },
  { name: "진 힐라", difficulty: "하드", level: 250, hp: 122.451 * 조, def: 300 },
  { name: "선택받은 세렌", difficulty: "노멀", level: 270, hp: (35.6 + 105.6 * (1 + 2 * 0.131)) * 조, def: 380, note: SEREN },   // 168.9조,
  { name: "선택받은 세렌", difficulty: "하드", level: 275, hp: (85.6 + 242.4 * (1 + 2 * 0.139)) * 조, def: 380, note: SEREN },   // 395.4조,
  { name: "선택받은 세렌", difficulty: "익스트림", level: 280, hp: (896.3 + 3503.6 * (1 + 2 * 0.139)) * 조, def: 380, note: SEREN },   // 5373.9조 — 익스트림 초당 보호막은 문서에 "?%" 라 하드 값,
  { name: "감시자 칼로스", difficulty: "이지", level: 270, hp: 238.3 * 조, def: 380 },
  { name: "감시자 칼로스", difficulty: "노멀", level: 280, hp: 704.8 * 조, def: 380 },
  { name: "감시자 칼로스", difficulty: "카오스", level: 285, hp: 3420 * 조, def: 380 },
  { name: "감시자 칼로스", difficulty: "익스트림", level: 285, hp: 1.44 * 경, def: 380 },
  { name: "최초의 대적자", difficulty: "이지", level: 270, hp: 386.5 * 조, def: 380, dmgMul: 1.2, note: ORDER },
  { name: "최초의 대적자", difficulty: "노멀", level: 280, hp: 1115.2 * 조, def: 380, dmgMul: 1.2, note: ORDER },
  { name: "최초의 대적자", difficulty: "하드", level: 285, hp: 7177.9 * 조, def: 380, dmgMul: 1.2, note: ORDER },
  { name: "최초의 대적자", difficulty: "익스트림", level: 290, hp: 2.27532 * 경, def: 380, dmgMul: 1.2, note: ORDER },
  { name: "카링", difficulty: "이지", level: 275, hp: (65.495 * 3 + 71.19 + 73.75) * 조, def: 380, note: KARING },
  { name: "카링", difficulty: "노멀", level: 285, hp: (270.5 * 3 + 317.3 + 313.2) * 조, def: 380, note: KARING },
  { name: "카링", difficulty: "하드", level: 285, hp: (621.7 * 3 + 957.3 + 1179) * 조, def: 380, note: KARING },
  { name: "카링", difficulty: "익스트림", level: 285, hp: (4080.2 * 3 + 4698.5 + 4404.6) * 조, def: 380, note: KARING }, // 문서 본문 합계(페이즈 합은 3.19경 — 문서 안에서 어긋남)
  { name: "찬란한 흉성", difficulty: "노멀", level: 280, hp: 2235.84 * 조, def: 380, dmgMul: 1.3, note: STAR },
  { name: "찬란한 흉성", difficulty: "하드", level: 280, hp: 1.00232 * 경, def: 380, dmgMul: 1.3, note: STAR },
  { name: "림보", difficulty: "노멀", level: 285, hp: 4368.6 * 조, def: 380 },
  { name: "림보", difficulty: "하드", level: 285, hp: 8391.6 * 조, def: 380 },
  { name: "림보", difficulty: "익스트림", level: 285, hp: 4.54 * 경, def: 380 },
  { name: "발드릭스", difficulty: "노멀", level: 290, hp: 5621.9 * 조, def: 380 }, // 방어율은 문서에 없음 — 같은 시기 보스처럼 380%
  { name: "발드릭스", difficulty: "하드", level: 290, hp: 1.263 * 경, def: 380 },
  { name: "발드릭스", difficulty: "익스트림", level: 290, hp: 5.39 * 경, def: 380 },
  { name: "유피테르", difficulty: "노멀", level: 295, hp: 6980.8 * 조, def: 380 },
  { name: "유피테르", difficulty: "하드", level: 295, hp: 3.2 * 경, def: 380 },
  { name: "벨로나", difficulty: "이지", level: 280, hp: 779 * 조, def: 380, dmgMul: 1.3, note: BELLONA },
  { name: "벨로나", difficulty: "노멀", level: 280, hp: 4122 * 조, def: 380, dmgMul: 1.3, note: BELLONA },
  { name: "벨로나", difficulty: "하드", level: 280, hp: 1.3716 * 경, def: 380, dmgMul: 1.3, note: BELLONA },
  { name: "검은 마법사", difficulty: "하드", level: 265, hp: 165.8475 * 조, def: 300 },
  { name: "검은 마법사", difficulty: "익스트림", level: 280, hp: 3257.047 * 조, def: 300 },
  // 데스티니 무기 초월 퀘스트 "결전" 보스(2026-10-31 — 나무위키 "데스티니 무기" 2026-10-27 판): 혼자서 격파, 지정 난이도(세렌 하드·칼로스 카오스·나머지 하드). 체력은 그 문서의 "초월 퀘스트 보스 실질 체력"(최종 데미지 증감을 넣은 체감 체력 — 하드 체력의 약 1.5배 + 최종뎀 증감) 그대로 — 그래서 dmgMul 없음.
  // 메이플스카우터는 지정 난이도 체력에 최종뎀 증감만 곱해(세렌 ×0.2·대적자 ×0.8·카링 ×1.2·칼로스·림보·발드릭스 ×1) 우리보다 1.5배쯤 후하게 나옴 — 게임 실측 전엔 나무위키 값
  { name: "선택받은 세렌", difficulty: "데스티니", level: 275, hp: 2415 * 조, def: 380, base: "하드", mode: "destiny", note: "하드 세렌 · 혼자서 격파 · 최종 데미지 80% 감소(체력에 반영)" },
  { name: "감시자 칼로스", difficulty: "데스티니", level: 285, hp: 5120 * 조, def: 380, base: "카오스", mode: "destiny", note: "카오스 칼로스 · 혼자서 격파 · 데스 카운트 3" },
  { name: "카링", difficulty: "데스티니", level: 285, hp: (621.7 * 3 + 957.3 + 1179) * (8816.8 / 6873.3) * 조, def: 380, base: "하드", mode: "destiny", note: "하드 카링 · 혼자서 격파 · 최종 데미지 20% 증가(체력에 반영) · 흉수 3 + 본체(하드 × 실질 체력 비)" },
  { name: "최초의 대적자", difficulty: "데스티니", level: 285, hp: 1.463 * 경, def: 380, base: "하드", mode: "destiny", dmgMul: 1.2, note: "하드 대적자 · 혼자서 격파 · 최종 데미지 20% 감소(체력에 반영) · 피격 시 질서의 힘 감소량 50% 증가 · " + ORDER },
  { name: "림보", difficulty: "데스티니", level: 285, hp: 1.2432 * 경, def: 380, base: "하드", mode: "destiny", note: "하드 림보 · 혼자서 격파 · 침식 수치 800으로 시작" },
  { name: "발드릭스", difficulty: "데스티니", level: 290, hp: 2.01 * 경, def: 380, base: "하드", mode: "destiny", note: "하드 발드릭스 · 혼자서 격파 · 피격 시 받는 데미지 30% 증가" },
  // 유니온 챔피언 평가전 "챔피언 모드"(2026-10-31 — 나무위키 "유니온 챔피언" 2026-10-30 판): 1인 파티, 지정 난이도 체력 그대로, 최종 데미지 30% 감소(검은 마법사는 25%). 스카우터 CHAMPION 칸과 같음(그 난이도 × 0.7)
  { name: "스우", difficulty: "챔피언", level: 210, hp: 22.8 * 조, def: 300, base: "하드", mode: "champion", dmgMul: 0.7, note: "하드 스우 · 혼자서 격파 · 최종 데미지 30% 감소 (B등급)" },
  { name: "진 힐라", difficulty: "챔피언", level: 250, hp: 122.451 * 조, def: 300, base: "하드", mode: "champion", dmgMul: 0.7, note: "하드 진 힐라 · 혼자서 격파 · 최종 데미지 30% 감소 (A등급)" },
  { name: "검은 마법사", difficulty: "챔피언", level: 265, hp: 165.8475 * 조, def: 300, base: "하드", mode: "champion", dmgMul: 0.75, note: "하드 검은 마법사 · 혼자서 격파 · 최종 데미지 25% 감소 (S등급)" },
  { name: "선택받은 세렌", difficulty: "챔피언", level: 275, hp: (85.6 + 242.4 * (1 + 2 * 0.139)) * 조, def: 380, base: "하드", mode: "champion", dmgMul: 0.7, note: "하드 세렌(여명 보호막 포함) · 혼자서 격파 · 최종 데미지 30% 감소 (SS등급)" },
  { name: "감시자 칼로스", difficulty: "챔피언", level: 280, hp: 704.8 * 조, def: 380, base: "노멀", mode: "champion", dmgMul: 0.7, note: "노멀 칼로스 · 혼자서 격파 · 최종 데미지 30% 감소 (SSS등급)" },
];
/** 제약 모드 보스 — 모드마다 따로(2026-10-31 사용자 "유니온 챔피언·데스티니 각각으로 분리"), 체감 체력 큰 순. 보스 탭 스위치가 켜졌을 때만 */
const modeBosses = (mode: "destiny" | "champion") => BOSS_HP.filter((b) => b.mode === mode).sort((a, b) => b.hp / (b.dmgMul ?? 1) - a.hp / (a.dmgMul ?? 1));
export const DESTINY_BOSSES: BossHp[] = modeBosses("destiny");
export const CHAMPION_BOSSES: BossHp[] = modeBosses("champion");

export const bossHp = (name: string, difficulty: string) => BOSS_HP.find((b) => b.name === name && b.difficulty === difficulty) ?? null;

/**
 * 요구 포스 — 게임 자료 보스 맵 info.barrierArc(barrier)·barrierAut(maple-wz v20261023 Map, 2026-10-27). 페이즈마다 다르면 가장 높은 맵(세렌 1페이즈 150 → 200, 칼로스 노멀 250 → 300)
 * 표에 없는 보스는 요구 포스 없음
 */
const ARC: Record<string, number> = {
  "루시드|이지": 360, "루시드|노멀": 360, "루시드|하드": 360,
  "윌|이지": 560, "윌|노멀": 760, "윌|하드": 760,
  "더스크|노멀": 730, "더스크|카오스": 730,
  "듄켈|노멀": 850, "듄켈|하드": 850,
  "진 힐라|노멀": 820, "진 힐라|하드": 900,
  "검은 마법사|하드": 1320, "검은 마법사|익스트림": 1320,
  "진 힐라|챔피언": 900, "검은 마법사|챔피언": 1320,
};
const AUT: Record<string, number> = {
  "선택받은 세렌|노멀": 200, "선택받은 세렌|하드": 200, "선택받은 세렌|익스트림": 200,
  "감시자 칼로스|이지": 200, "감시자 칼로스|노멀": 300, "감시자 칼로스|카오스": 330, "감시자 칼로스|익스트림": 440,
  "최초의 대적자|이지": 220, "최초의 대적자|노멀": 320, "최초의 대적자|하드": 340, "최초의 대적자|익스트림": 460,
  "카링|이지": 230, "카링|노멀": 330, "카링|하드": 350, "카링|익스트림": 480,
  "벨로나|이지": 400, "벨로나|노멀": 450, "벨로나|하드": 550,
  "찬란한 흉성|노멀": 400, "찬란한 흉성|하드": 550,
  "림보|노멀": 500, "림보|하드": 500, "림보|익스트림": 810,
  "발드릭스|노멀": 700, "발드릭스|하드": 700, "발드릭스|익스트림": 830,
  "유피테르|노멀": 810, "유피테르|하드": 810,
  "선택받은 세렌|데스티니": 200, "감시자 칼로스|데스티니": 330, "최초의 대적자|데스티니": 340, "카링|데스티니": 350, "림보|데스티니": 500, "발드릭스|데스티니": 700,
  "선택받은 세렌|챔피언": 200, "감시자 칼로스|챔피언": 300,
};
/** 어센틱·그랜드 어센틱심볼 11레벨 효과 "그 지역 보스 공격 시 데미지 +20%"(넥슨 게임정보·인벤 2025-12 목록 — 아르테리아는 나무위키 "찬란한 흉성·벨로나" — 2026-10-27 사용자 "그대로 넣어 둬", 기어드락 → 유피테르는 검색 요약 — 2026-10-27 사용자 "넣어") */
const SYMBOL_BOSS: Record<string, string> = {
  "선택받은 세렌": "세르니움", "감시자 칼로스": "아르크스", "최초의 대적자": "오디움", "카링": "도원경",
  "찬란한 흉성": "아르테리아", "벨로나": "아르테리아", "림보": "카르시온", "발드릭스": "탈라하트", "유피테르": "기어드락",
};

/** 레벨 차이 보정(나무위키 "메이플스토리/스탯" — 백엔드 엔진 `Character.levelBonus` 와 같은 식, 바꾸면 둘 다): 5 이상 120%, 0 110%, −1 105.84 … −5 88, −6 부터 ⌈2.5 × (40 + 차이)⌉%, −40 이하 0 */
export function levelBonus(d: number) {
  if (d >= 5) return 1.2;
  if (d >= 0) return 1.1 + 0.02 * d;
  const neg = [1.0584, 1.007, 0.9672, 0.918, 0.88];
  if (d >= -5) return neg[-d - 1];
  return d <= -40 ? 0 : Math.ceil(2.5 * (40 + d)) / 100;
}

/** 아케인포스 배율(위키 19): 보유 ÷ 요구 150%↑ 1.5 · 130 1.3 · 110 1.1 · 100 1.0 · 70 0.8 · 50 0.7 · 30 0.6 · 10 0.3 · 그 아래 0.1 */
export function arcBonus(have: number, need: number) {
  const r = have / need;
  return r >= 1.5 ? 1.5 : r >= 1.3 ? 1.3 : r >= 1.1 ? 1.1 : r >= 1 ? 1 : r >= 0.7 ? 0.8 : r >= 0.5 ? 0.7 : r >= 0.3 ? 0.6 : r >= 0.1 ? 0.3 : 0.1;
}
/** 어센틱포스 배율(위키 19): 보유 − 요구 +10 마다 +5%p(최대 125%), −10 마다 −10%p, −100 이하 5% */
export function autBonus(have: number, need: number) {
  const d = have - need;
  if (d >= 0) return 1 + Math.min(5, Math.floor(d / 10)) * 0.05;
  if (d <= -100) return 0.05;
  return 1 - Math.ceil(-d / 10) * 0.1;
}

/** 캐릭터의 포스·심볼 — 스탯창 "아케인포스"·"어센틱포스"(심볼 밖 출처까지 합친 값), 어센틱 심볼 지역 → 레벨(없으면 0) */
export type BossChar = { arc: number; aut: number; symbols: Record<string, number> };
/** 캐릭터 정보(stat·symbol 부분)에서 포스·심볼 — 메이플 서치 보스 탭·메이플 플랜 주간 보스가 같이 쓴다. 둘 다 없으면 null */
export function bossCharOf(data: { stat?: Record<string, string>; symbol?: unknown } | null | undefined): BossChar | null {
  const n = (v: unknown) => Number(String(v ?? "").replace(/,/g, "")) || 0;
  const syms = (data?.symbol as { name: string; level: number }[] | undefined) ?? [];
  if (!data?.stat && !syms.length) return null;
  const symbols: Record<string, number> = {};
  for (const s of syms) if (s.name.includes("어센틱")) symbols[s.name.replace(/^.*: */, "")] = s.level;
  return { arc: n(data?.stat?.["아케인포스"]), aut: n(data?.stat?.["어센틱포스"]), symbols };
}
/** 보스마다 DPM(같은 레벨·방어율 380%·포스 1.0)을 다시 맞추는 항목 — 화면이 손실 표시·설명에 씀 */
export type BossFactors = { level: number; force: number; forceNeed: number | null; forceKind: "arc" | "aut" | null; symbol: number; symbolRegion: string | null };

export function bossFactors(level: number, dmgBoss: number, b: BossHp, c: BossChar | null): BossFactors {
  const key = `${b.name}|${b.difficulty}`;
  const arc = ARC[key], aut = AUT[key];
  const force = !c ? 1 : arc ? arcBonus(c.arc, arc) : aut ? autBonus(c.aut, aut) : 1;
  const region = SYMBOL_BOSS[b.name] ?? null;
  // 데미지 +20% 는 데미지·보공과 더함 → (1 + 데미지 + 보공 + 20%) ÷ (1 + 데미지 + 보공)
  const symbol = c && region && (c.symbols[region] ?? 0) >= 11 ? (1 + (dmgBoss + 20) / 100) / (1 + dmgBoss / 100) : 1;
  return { level: levelBonus(level - b.level) / 1.1, force, forceNeed: arc ?? aut ?? null, forceKind: arc ? "arc" : aut ? "aut" : null, symbol, symbolRegion: region };
}

/**
 * 보스 비율 — 제한 시간(20분) 동안 넣는 딜 ÷ 보스 체력.
 * DPM 은 방어율 380%·같은 레벨·포스 추가 데미지 없음 기준이라 보스마다 다시 맞춘다: × 방어율 보정 비 × 레벨 보정 ÷ 110% × 포스 배율 × 심볼 11레벨 보정
 */
export function bossRatio(fightDamage: number, ied: number, level: number, b: BossHp, f?: BossFactors) {
  const left = 1 - ied / 100;
  const base = Math.max(0, 1 - 3.8 * left);
  const here = Math.max(0, 1 - (b.def / 100) * left);
  if (base <= 0) return 0;
  const k = f ? f.level * f.force * f.symbol : levelBonus(level - b.level) / 1.1;
  return (fightDamage * (here / base) * k * (b.dmgMul ?? 1)) / b.hp;
}
