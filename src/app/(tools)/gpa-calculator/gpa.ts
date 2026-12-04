export type Scale = "4.5" | "4.3";

export const GRADES: Record<Scale, [string, number][]> = {
  "4.5": [["A+", 4.5], ["A0", 4], ["B+", 3.5], ["B0", 3], ["C+", 2.5], ["C0", 2], ["D+", 1.5], ["D0", 1], ["F", 0]],
  "4.3": [["A+", 4.3], ["A0", 4], ["A-", 3.7], ["B+", 3.3], ["B0", 3], ["B-", 2.7], ["C+", 2.3], ["C0", 2], ["C-", 1.7], ["D+", 1.3], ["D0", 1], ["D-", 0.7], ["F", 0]],
};
/** 평점에 넣지 않는 성적 — P 는 이수 학점에만, NP 는 어디에도 */
export const PASS = ["P", "NP"];

export interface Course { name: string; credit: string; grade: string }

export function calc(scale: Scale, courses: Course[]) {
  const points = new Map(GRADES[scale]);
  let graded = 0, sum = 0, earned = 0, failed = 0;
  for (const c of courses) {
    const credit = Number(c.credit);
    if (!(credit > 0)) continue;
    if (c.grade === "P") earned += credit;
    const point = points.get(c.grade);
    if (point === undefined) continue;
    graded += credit;
    sum += point * credit;
    if (point > 0) earned += credit;
    else failed += credit;
  }
  return { gpa: graded ? sum / graded : null, graded, earned, failed };
}

/** 소수 둘째 자리까지 버림(성적표 방식) */
export const floor2 = (n: number) => (Math.floor(n * 100 + 1e-9) / 100).toFixed(2);
