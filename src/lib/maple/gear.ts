import { itemIcon } from "@/lib/maple/icon";

// 자주 강화하는 장비 — 스타포스·추가옵션·큐브·주문서 계산기가 함께 씀(2026-10-31 사용자 "아이템은 공통되게").
// 부위(종류)를 고르면 그 아래에 그림이 나오고, 그림을 누르면 장비 레벨을 맞춤. 이름·레벨은 게임 자료 추출본(String/Eqp·Character info.reqLevel)
// 세트 장비는 전사 것을 대표 그림으로. 업그레이드 횟수도 추출본 info.tuc. 모두 보스 장비(bossReward) — 추가옵션 4줄

export type GearPart =
  | "무기" | "보조무기" | "엠블렘"
  | "모자" | "상의" | "하의" | "한벌옷" | "신발" | "장갑" | "망토"
  | "어깨장식" | "벨트" | "얼굴장식" | "눈장식" | "귀고리" | "펜던트" | "반지" | "기계심장";

export const GEAR_PARTS: GearPart[] = [
  "무기", "보조무기", "엠블렘",
  "모자", "상의", "하의", "한벌옷", "신발", "장갑", "망토",
  "어깨장식", "벨트", "얼굴장식", "눈장식", "귀고리", "펜던트", "반지", "기계심장",
];

export interface GearItem {
  part: GearPart;
  name: string;
  level: number;
  id: number;
  /** 업그레이드 가능 횟수(info.tuc — 2025-04 황금 망치 대신 +1 된 값) — 주문서 계산기가 씀 */
  slots: number;
}

export const GEAR_ITEMS: GearItem[] = [
  { part: "무기", name: "파프니르 무기", level: 150, id: 1402196, slots: 9 },
  { part: "무기", name: "앱솔랩스 무기", level: 160, id: 1402251, slots: 9 },
  { part: "무기", name: "아케인셰이드 무기", level: 200, id: 1402259, slots: 9 },
  { part: "무기", name: "데스티니 무기", level: 250, id: 1402290, slots: 8 },
  { part: "보조무기", name: "아스트라 보조무기", level: 200, id: 1720002, slots: 0 },
  { part: "엠블렘", name: "골드 메이플리프 엠블렘", level: 100, id: 1190301, slots: 0 },
  { part: "엠블렘", name: "미트라의 분노", level: 200, id: 1190555, slots: 0 },
  { part: "모자", name: "파프니르 모자 (하이네스)", level: 150, id: 1003797, slots: 12 },
  { part: "모자", name: "앱솔랩스 모자", level: 160, id: 1004422, slots: 12 },
  { part: "모자", name: "아케인셰이드 모자", level: 200, id: 1004808, slots: 12 },
  { part: "모자", name: "에테르넬 모자", level: 250, id: 1005980, slots: 12 },
  { part: "상의", name: "파프니르 상의 (이글아이)", level: 150, id: 1042254, slots: 8 },
  { part: "상의", name: "에테르넬 상의", level: 250, id: 1042433, slots: 8 },
  { part: "하의", name: "파프니르 하의 (트릭스터)", level: 150, id: 1062165, slots: 8 },
  { part: "하의", name: "에테르넬 하의", level: 250, id: 1062285, slots: 8 },
  { part: "한벌옷", name: "앱솔랩스 한벌옷", level: 160, id: 1052882, slots: 13 },
  { part: "한벌옷", name: "아케인셰이드 한벌옷", level: 200, id: 1053063, slots: 13 },
  { part: "신발", name: "앱솔랩스 신발", level: 160, id: 1073030, slots: 8 },
  { part: "신발", name: "아케인셰이드 신발", level: 200, id: 1073158, slots: 8 },
  { part: "신발", name: "에테르넬 신발", level: 250, id: 1073629, slots: 8 },
  { part: "장갑", name: "앱솔랩스 장갑", level: 160, id: 1082636, slots: 8 },
  { part: "장갑", name: "아케인셰이드 장갑", level: 200, id: 1082695, slots: 8 },
  { part: "장갑", name: "에테르넬 장갑", level: 250, id: 1082760, slots: 8 },
  { part: "망토", name: "앱솔랩스 망토", level: 160, id: 1102775, slots: 8 },
  { part: "망토", name: "아케인셰이드 망토", level: 200, id: 1102940, slots: 8 },
  { part: "망토", name: "에테르넬 망토", level: 250, id: 1103433, slots: 8 },
  { part: "어깨장식", name: "앱솔랩스 어깨장식", level: 160, id: 1152174, slots: 2 },
  { part: "어깨장식", name: "아케인셰이드 어깨장식", level: 200, id: 1152196, slots: 2 },
  { part: "어깨장식", name: "에테르넬 어깨장식", level: 250, id: 1152212, slots: 2 },
  { part: "벨트", name: "골든 클로버 벨트", level: 140, id: 1132272, slots: 4 },
  { part: "벨트", name: "몽환의 벨트", level: 200, id: 1132308, slots: 4 },
  { part: "얼굴장식", name: "트와일라이트 마크", level: 140, id: 1012757, slots: 4 },
  { part: "얼굴장식", name: "루즈 컨트롤 머신 마크", level: 160, id: 1012632, slots: 6 },
  { part: "눈장식", name: "마력이 깃든 안대", level: 160, id: 1022278, slots: 4 },
  { part: "눈장식", name: "굶주리는 핏빛 원혼", level: 250, id: 1022397, slots: 5 },
  { part: "귀고리", name: "에스텔라 이어링", level: 160, id: 1032330, slots: 7 },
  { part: "귀고리", name: "커맨더 포스 이어링", level: 200, id: 1032316, slots: 7 },
  { part: "펜던트", name: "데이브레이크 펜던트", level: 140, id: 1122443, slots: 6 },
  { part: "펜던트", name: "도미네이터 펜던트", level: 140, id: 1122150, slots: 6 },
  { part: "펜던트", name: "고통의 근원", level: 160, id: 1122430, slots: 6 },
  { part: "펜던트", name: "죽음의 맹세", level: 250, id: 1122447, slots: 7 },
  { part: "반지", name: "마이스터링", level: 140, id: 1113055, slots: 2 },
  { part: "반지", name: "가디언 엔젤 링", level: 160, id: 1113313, slots: 3 },
  { part: "반지", name: "거대한 공포", level: 200, id: 1113306, slots: 3 },
  { part: "반지", name: "근원의 속삭임", level: 250, id: 1113341, slots: 4 },
  { part: "반지", name: "황홀한 악몽", level: 250, id: 1113360, slots: 4 },
  { part: "기계심장", name: "컴플리트 언더컨트롤", level: 200, id: 1672095, slots: 10 },
];

export const gearImage = (it: GearItem) => itemIcon(it.id);
