// 스도쿠 — 판은 81칸 배열(0 = 빈 칸). 풀이가 하나뿐인 문제만 만듦
import { shuffle } from "@/lib/random";

export type Difficulty = "easy" | "normal" | "hard";

// 남길 숫자 수 — 적을수록 어려움
const CLUES: Record<Difficulty, number> = { easy: 40, normal: 32, hard: 26 };

const ALL = 0x3fe; // 1~9 비트

export const rowOf = (i: number) => Math.floor(i / 9);
export const colOf = (i: number) => i % 9;
const boxOf = (i: number) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);

// 같은 줄·칸·상자의 칸 번호 (자기 자신 제외)
export const PEERS = Array.from({ length: 81 }, (_, i) =>
  Array.from({ length: 81 }, (_, j) => j).filter((j) => j !== i && (rowOf(j) === rowOf(i) || colOf(j) === colOf(i) || boxOf(j) === boxOf(i))),
);

function candidates(grid: number[], i: number) {
  let used = 0;
  for (const j of PEERS[i]) used |= 1 << grid[j];
  return ALL & ~used;
}

// 풀이 수 세기 (limit 개 찾으면 멈춤) — 후보가 가장 적은 칸부터
function countSolutions(grid: number[], limit: number): number {
  let best = -1;
  let bestMask = 0;
  let bestCount = 10;
  for (let i = 0; i < 81; i++) {
    if (grid[i]) continue;
    const mask = candidates(grid, i);
    const n = popcount(mask);
    if (n === 0) return 0;
    if (n < bestCount) {
      best = i;
      bestMask = mask;
      bestCount = n;
    }
  }
  if (best < 0) return 1;
  let total = 0;
  for (let d = 1; d <= 9 && total < limit; d++) {
    if (!(bestMask & (1 << d))) continue;
    grid[best] = d;
    total += countSolutions(grid, limit - total);
  }
  grid[best] = 0;
  return total;
}

function popcount(n: number) {
  let c = 0;
  for (let x = n; x; x &= x - 1) c++;
  return c;
}

// 빈 판을 무작위 순서로 채움
function fill(grid: number[], at = 0): boolean {
  if (at === 81) return true;
  const mask = candidates(grid, at);
  for (const d of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (!(mask & (1 << d))) continue;
    grid[at] = d;
    if (fill(grid, at + 1)) return true;
  }
  grid[at] = 0;
  return false;
}

export function generate(difficulty: Difficulty) {
  const solution = Array<number>(81).fill(0);
  fill(solution);
  const puzzle = [...solution];
  let clues = 81;
  for (const i of shuffle(Array.from({ length: 81 }, (_, k) => k))) {
    if (clues <= CLUES[difficulty]) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (countSolutions([...puzzle], 2) === 1) clues--;
    else puzzle[i] = keep;
  }
  return { puzzle, solution };
}
