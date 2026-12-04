import { randomIndex } from "@/lib/random";

interface Level {
  key: string;
  label: string;
  cols: number;
  rows: number;
  mines: number;
}

export const LEVELS: Level[] = [
  { key: "easy", label: "초급", cols: 9, rows: 9, mines: 10 },
  { key: "normal", label: "중급", cols: 16, rows: 16, mines: 40 },
  { key: "hard", label: "고급", cols: 30, rows: 16, mines: 99 },
];

export interface Cell {
  mine: boolean;
  near: number; // 주변 지뢰 수
  open: boolean;
  flag: boolean;
}

export const emptyBoard = (level: Level): Cell[] =>
  Array.from({ length: level.cols * level.rows }, () => ({ mine: false, near: 0, open: false, flag: false }));

function neighbors(level: Level, i: number) {
  const x = i % level.cols;
  const y = Math.floor(i / level.cols);
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < level.cols && ny < level.rows) out.push(ny * level.cols + nx);
    }
  return out;
}

// 첫 칸을 연 뒤 지뢰를 묻음 — 첫 칸과 그 둘레에는 묻지 않아 처음에 넓게 열림
export function plantMines(level: Level, board: Cell[], first: number): Cell[] {
  const safe = new Set([first, ...neighbors(level, first)]);
  const spots = board.map((_, i) => i).filter((i) => !safe.has(i));
  const next = board.map((c) => ({ ...c, mine: false }));
  for (let n = 0; n < level.mines && spots.length; n++) {
    const pick = spots.splice(randomIndex(spots.length), 1)[0];
    next[pick].mine = true;
  }
  next.forEach((c, i) => (c.near = neighbors(level, i).filter((j) => next[j].mine).length));
  return next;
}

// 칸 열기 — 주변 지뢰가 0 이면 이어서 염. 지뢰를 열었으면 hit
export function openCell(level: Level, board: Cell[], start: number) {
  const next = board.map((c) => ({ ...c }));
  let hit = false;
  const stack = [start];
  while (stack.length) {
    const i = stack.pop()!;
    const c = next[i];
    if (c.open || c.flag) continue;
    c.open = true;
    if (c.mine) hit = true;
    else if (c.near === 0) stack.push(...neighbors(level, i));
  }
  return { board: next, hit };
}

// 숫자 칸 누르기 — 둘레 깃발 수가 숫자와 같으면 나머지를 모두 염
export function chord(level: Level, board: Cell[], i: number) {
  const around = neighbors(level, i);
  if (!board[i].open || around.filter((j) => board[j].flag).length !== board[i].near) return null;
  let next = board;
  let hit = false;
  for (const j of around) {
    if (next[j].open || next[j].flag) continue;
    const r = openCell(level, next, j);
    next = r.board;
    hit ||= r.hit;
  }
  return { board: next, hit };
}

export const isCleared = (board: Cell[]) => board.every((c) => c.mine || c.open);
