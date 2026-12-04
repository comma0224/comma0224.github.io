// 출처: 나무위키 "배고픈 무토" 5.2 레시피·재료 위치 그림, "프로텍트 에스페라" 3. 공략 (2026-10-10 확인)
// 에스페라 순서 원 출처: 메이플스토리 인벤 팁 게시판 "프로텍트 에스페라 첫10발컷 상세공략" (2021-08) — 출처 표시 조건

type Ingredient = "발굽" | "갈기" | "물갈퀴" | "발톱" | "등껍질" | "깃털" | "껍질" | "발바닥" | "츄릅열매";

interface Recipe {
  names: [string, string]; // 같은 레시피의 두 이름
  items: [Ingredient, number][];
}

export const RECIPES: Recipe[] = [
  { names: ["헉튀김", "낄낄볶음밥"], items: [["발굽", 5], ["갈기", 10]] },
  { names: ["앗볶음", "깔깔만두"], items: [["껍질", 5], ["발바닥", 10]] },
  { names: ["이런 면", "휴피자"], items: [["발굽", 5], ["갈기", 5], ["물갈퀴", 10]] },
  { names: ["저런찜", "하빵"], items: [["껍질", 5], ["발바닥", 5], ["등껍질", 10]] },
  { names: ["허허말이", "오잉피클"], items: [["갈기", 5], ["물갈퀴", 5], ["깃털", 10]] },
  { names: ["호호탕", "큭큭죽"], items: [["물갈퀴", 5], ["등껍질", 5], ["발톱", 10]] },
  { names: ["크헉구이", "흑흑화채"], items: [["츄릅열매", 1], ["껍질", 5], ["발바닥", 5], ["깃털", 10]] },
  { names: ["으악샐러드", "엉엉순대"], items: [["츄릅열매", 1], ["갈기", 5], ["등껍질", 5], ["발톱", 10]] },
];

/** 재료가 나오는 대략 위치 — 나무위키 그림을 5칸 2줄로 옮김 (위층 3곳, 아래층 5곳, 시작은 아래 가운데) */
export const MAP: { row: "top" | "bottom"; col: number; item: Ingredient }[] = [
  { row: "top", col: 1, item: "물갈퀴" },
  { row: "top", col: 3, item: "발톱" },
  { row: "top", col: 5, item: "등껍질" },
  { row: "bottom", col: 1, item: "갈기" },
  { row: "bottom", col: 2, item: "발굽" },
  { row: "bottom", col: 3, item: "깃털" },
  { row: "bottom", col: 4, item: "껍질" },
  { row: "bottom", col: 5, item: "발바닥" },
];

/** 에스페라 포탑 각도 눈금 — "구역-눈금" (1-1 = 위로 수직 … 6-4 = 수평), 구역 1~5 는 눈금 3개, 6 은 4개 */
export const tickIndex = (mark: string) => {
  const [a, b] = mark.split("-").map(Number);
  return (a - 1) * 3 + (b - 1);
};
export const TICKS = 18; // 0(1-1) ~ 18(6-4)

export const ESFERA: { type: "A" | "B"; how: string; shots: [string, number][] }[] = [
  { type: "A", how: "맨 윗줄에 차원문 3개, 포탑과 같은 높이에도 차원문이 있어요.", shots: [["3-1", 1], ["4-2.5", 1], ["4-2", 1], ["4-3.5", 1], ["5-2", 2], ["6-1", 3], ["6-3", 1]] },
  { type: "B", how: "맨 윗줄에 차원문 5개, 포탑과 같은 높이에는 없어요.", shots: [["2-3", 1], ["4-1", 1], ["4-3", 2], ["4-3.5", 1], ["5-2", 2], ["5-3.5", 2], ["6-1", 1]] },
];

export const ESFERA_SOURCE = "https://www.inven.co.kr/board/maple/2304/28788";
