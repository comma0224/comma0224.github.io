import { mapleAsset } from "@/lib/maple/icon";

// 경험치 증가 요소 — 나무위키 "메이플스토리/레벨" 8.1.1 (2026-10-11 확인). 모두 더한 값이 사냥할 때 '추가 경험치'
// 그림: public/maple/exp/bonus/{icon}.webp(위컴알 원본 아이콘 — 사용자 10-16). icon 이 '/' 로 시작하면 그 주소 — 같은 그림은 한 곳(사용자 11-01: 버프는 메이플 워치, 심볼은 심볼 그림)

/**
 * 칸 하나 — value 가 있으면 체크(그 값으로 켜짐), 없으면 % 를 직접 넣는 칸.
 * 같은 id 의 체크 칸은 하나만 켜짐 (경험치 쿠폰 1.5·2·3·4배 등 — 점선으로 묶음)
 */
interface BonusTile {
  key: string;
  id: string;
  name: string;
  group: string;
  icon?: string;
  value?: number;
  /** 칸 아래 짧은 이름 */
  short?: string;
  /** 고를 수 있는 값이 몇 개 없으면 드롭박스 [이름, %] */
  options?: [string, number][];
  note?: string;
}

const pct = (vs: number[]) => vs.map((v): [string, number] => [`${v}%`, v]);

export const BONUS_TILES: BonusTile[] = [
  { key: "mercedes", short: "메르세데스", id: "mercedes", group: "패시브·스킬", icon: "mercedes", name: "메르세데스 링크 (엘프의 축복)", options: [["1레벨", 10], ["2레벨", 15], ["3레벨", 20]] },
  { key: "zero", short: "제로", id: "zero", group: "패시브·스킬", icon: "zero", name: "제로 유니온 공격대원", options: [["B", 4], ["A", 6], ["S", 8], ["SS", 10], ["SSS", 12]] },
  { key: "union", short: "유니온 배치", id: "union", group: "패시브·스킬", icon: "union", name: "유니온 확장 스탯 획득 경험치", note: "점령 칸마다 0.25%" },
  { key: "artifact", short: "아티팩트", id: "artifact", group: "패시브·스킬", icon: "artifact", name: "유니온 아티팩트 획득 경험치", options: pct([6, 12]) },
  { key: "hyper", short: "하이퍼 스탯", id: "hyper", group: "패시브·스킬", icon: "hyper", name: "하이퍼 스탯 획득 경험치", options: pct([2.5, 5, 7, 10]) },
  { key: "holy", short: "홀리 심볼", id: "holy", group: "패시브·스킬", icon: "holy", name: "쓸만한 홀리 심볼", note: "20~35% · 비숍 홀리 심볼 50%, 하이퍼 익스피리언스 70%" },
  { key: "janus", short: "솔 야누스", id: "janus", group: "패시브·스킬", icon: "/maple/exp/bonus/sol-janus.png", name: "솔 야누스", options: pct([10, 25, 50, 75, 100]) },
  { key: "dice", short: "럭키 다이스", id: "dice", group: "패시브·스킬", icon: "dice", name: "해적 럭키 다이스 (6)", options: pct([30, 40, 50]), note: "해적을 불러오면 30%" },
  { key: "authentic", short: "어센틱 11", id: "authentic", group: "패시브·스킬", icon: "/maple/symbol/1713000.webp", name: "어센틱심볼 11레벨", note: "11레벨 심볼마다 10%" },
  { key: "grand", short: "그랜드 어센틱", id: "grand", group: "패시브·스킬", icon: "/maple/symbol/1714000.webp", name: "그랜드 어센틱심볼 경험치 획득량", note: "탈라하트·기어드락 레벨마다" },
  { key: "champion", short: "챔피언의 가호", id: "champion", group: "패시브·스킬", icon: "champion", name: "챔피언의 가호", options: pct([5, 10, 15, 20, 25]) },
  { key: "coupon-100", short: "2배", id: "coupon", value: 100, group: "도핑", icon: "/maple/exp/bonus/exp-coupon-2x.png", name: "경험치 2배 쿠폰" },
  { key: "coupon-200", short: "3배", id: "coupon", value: 200, group: "도핑", icon: "/maple/exp/bonus/exp-coupon.png", name: "경험치 3배 쿠폰" },
  { key: "coupon-300", short: "4배", id: "coupon", value: 300, group: "도핑", icon: "/maple/exp/bonus/exp-coupon-mvp4.png", name: "경험치 4배 쿠폰" },
  { key: "extra-50", short: "추가 경험치 쿠폰", id: "extra", value: 50, group: "도핑", icon: "/maple/exp/bonus/extra-exp-coupon.png", name: "추가 경험치 쿠폰 50%" },
  { key: "extra-70", short: "경험치 뿌리기", id: "extra", value: 70, group: "도핑", icon: "/maple/exp/bonus/extra-exp-coupon-mvp70.png", name: "추가 경험치 70% (경험치 뿌리기)" },
  { key: "vip", short: "VIP", id: "vip", value: 15, group: "도핑", icon: "vip", name: "VIP 쿠폰 15%" },
  { key: "gold", short: "익스트림 골드", id: "gold", value: 10, group: "도핑", icon: "/maple/exp/bonus/extreme-gold.png", name: "익스트림 골드 10%" },
  { key: "elixir-10", short: "경험 축적의 비약", id: "elixir", value: 10, group: "도핑", icon: "/maple/exp/bonus/exp-accumulation-potion.png", name: "경험 축적의 비약 10%" },
  { key: "elixir-20", short: "고농축 경험 축적의 비약", id: "elixir", value: 20, group: "도핑", icon: "/maple/exp/bonus/exp-accumulation-potion-hc.png", name: "고농축 경험 축적의 비약 20%" },
  { key: "title", short: "칭호", id: "title", group: "장비·기타", icon: "title", name: "칭호", options: pct([10, 20, 100]) },
  { key: "pendant", short: "정령의 펜던트", id: "pendant", group: "장비·기타", icon: "pendant", name: "정령의 펜던트", options: [["일반", 30], ["블랙", 60]] },
  { key: "blood", short: "혈맹의 반지", id: "blood", group: "장비·기타", icon: "blood", name: "혈맹의 반지", options: [["일반", 10], ["블랙", 20]] },
  { key: "boost", short: "경험치 부스트 링", id: "boost", group: "장비·기타", icon: "boost", name: "경험치 부스트 링", options: [["일반", 15], ["블랙", 30]] },
  { key: "masterlabel", short: "마스터라벨", id: "masterlabel", group: "장비·기타", icon: "masterlabel", name: "마스터라벨 성장 플러스", options: [["1개", 25], ["2개", 40], ["3개", 55], ["4개", 70], ["5개", 100]] },
  { key: "pc", short: "PC방", id: "pc", group: "장비·기타", icon: "pc", name: "프리미엄 PC방", options: [["일반", 30], ["성수기", 80]] },
  { key: "burning", short: "버닝", id: "burning", group: "장비·기타", name: "버닝 필드", note: "단계당 10%" },
];

export const BONUS_GROUPS = [...new Set(BONUS_TILES.map((t) => t.group))];

/** 칸 그림 주소 — 메이플 워치 그림은 워치 판 값, 나머지는 public/maple 판 값을 붙인다(1년 캐시) */
export const bonusIcon = (icon?: string) =>
  !icon ? undefined : mapleAsset(icon.startsWith("/") ? icon : `/maple/exp/bonus/${icon}.webp`);
