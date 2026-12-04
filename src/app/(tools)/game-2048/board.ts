// 2048 판 — 칸 번호는 가로줄 순서(0~15). 움직임을 그리려고 숫자마다 id 를 둔다

import { randomIndex } from "@/lib/random";

export const SIZE = 4;
export type Dir = "up" | "down" | "left" | "right";

// new: 막 생김 · merged: 합쳐져 생김 · gone: 합쳐지며 사라짐(합쳐진 칸까지 움직인 뒤 다음 턴에 지움)
export interface Tile {
  id: number;
  value: number;
  cell: number;
  state?: "new" | "merged" | "gone";
}

let lastId = 0;
const tile = (value: number, cell: number, state?: Tile["state"]): Tile => ({ id: ++lastId, value, cell, state });

// 남아 있는 숫자만 길이 16 배열로 (0 은 빈칸)
export function toBoard(tiles: Tile[]) {
  const board = Array(SIZE * SIZE).fill(0);
  for (const t of tiles) if (t.state !== "gone") board[t.cell] = t.value;
  return board;
}

// 지난 턴 표시(생김·합쳐짐·사라짐)를 지운 판 — 되돌리기용
export const settle = (tiles: Tile[]) => tiles.filter((t) => t.state !== "gone").map((t) => ({ ...t, state: undefined }));

// 빈칸 하나에 2(90%) 또는 4(10%)
export function addTile(tiles: Tile[]) {
  const empty = toBoard(tiles).flatMap((v, i) => (v ? [] : [i]));
  if (!empty.length) return tiles;
  return [...tiles, tile(randomIndex(10) === 0 ? 4 : 2, empty[randomIndex(empty.length)], "new")];
}

export const newBoard = () => addTile(addTile([]));

// 방향마다 줄을 "앞쪽(합쳐지는 쪽)부터" 읽는 칸 번호
function lines(dir: Dir) {
  return Array.from({ length: SIZE }, (_, a) =>
    Array.from({ length: SIZE }, (_, b) => {
      if (dir === "left") return a * SIZE + b;
      if (dir === "right") return a * SIZE + (SIZE - 1 - b);
      if (dir === "up") return b * SIZE + a;
      return (SIZE - 1 - b) * SIZE + a;
    }),
  );
}

// 밀기 — 바뀐 게 없으면 moved=false. 한 번 합쳐진 칸은 그 턴에 다시 합쳐지지 않음
export function slide(tiles: Tile[], dir: Dir) {
  const at = new Map(tiles.filter((t) => t.state !== "gone").map((t) => [t.cell, t]));
  const next: Tile[] = [];
  let gained = 0;
  let moved = false;
  for (const line of lines(dir)) {
    const row = line.flatMap((c) => at.get(c) ?? []);
    let pos = 0;
    for (let i = 0; i < row.length; i++) {
      const a = row[i];
      const b = row[i + 1];
      const cell = line[pos++];
      if (b && a.value === b.value) {
        next.push({ ...a, cell, state: "gone" }, { ...b, cell, state: "gone" }, tile(a.value * 2, cell, "merged"));
        gained += a.value * 2;
        moved = true;
        i++;
      } else {
        if (a.cell !== cell) moved = true;
        next.push({ ...a, cell, state: undefined });
      }
    }
  }
  return { tiles: next, gained, moved };
}

export const canMove = (tiles: Tile[]) => (["up", "down", "left", "right"] as const).some((d) => slide(tiles, d).moved);
