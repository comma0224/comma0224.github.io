// 오목 컴퓨터 — 빈 칸마다 "내가 두면 생기는 모양"(공격)과 "상대가 두면 생기는 모양"(수비) 점수를 더해 가장 높은 칸에 둔다.
// 모양은 방향마다 그 칸 앞뒤 5칸을 보고 "한 수 더 두면 무엇이 되나"로 가른다 — 그래서 띈 삼(X_XX)·띈 사(XX_XX)도 이어진 것과 같이 보고,
// 막을 때는 띈 삼의 빈 곳(두면 열린 사가 되는 곳)을 막는다. 사삼·삼삼처럼 두 줄이 함께 생기는 칸은 더 쳐준다.
// 수읽기는 하지 않는 한 수 평가라 가볍다(모양은 줄 글자로 기억해 다시 계산하지 않음). 렌주 금수는 없음
export type Stone = 0 | 1 | 2; // 빈칸 · 흑 · 백

const DIRS: [number, number][] = [[1, 0], [0, 1], [1, 1], [1, -1]];
const R = 5; // 앞뒤로 보는 칸 수 — 줄은 11칸, 가운데(R)가 둘 칸

// 모양 — 클수록 강함
const ONE = 1;
const TWO = 2; // 한 수 더 두면 닫힌 삼
const OPEN_TWO = 3; // 한 수 더 두면 열린 삼
const THREE = 4; // 한 수 더 두면 사(막을 수 있음)
const OPEN_THREE = 5; // 한 수 더 두면 열린 사 — 띈 삼 포함
const FOUR = 6; // 다섯이 되는 빈 곳이 하나
const OPEN_FOUR = 7; // 다섯이 되는 빈 곳이 둘 이상 — 못 막음
const FIVE = 8;

const SHAPE_SCORE = [0, 1, 10, 50, 100, 2_000, 2_500, 100_000, 10_000_000];
const FOUR_THREE = 95_000; // 사가 둘이거나 사 + 열린 삼 — 다음 수에 이김 (상대 열린 삼 막기보다 앞)
const DOUBLE_THREE = 20_000; // 열린 삼 둘 — 상대에게 사가 없으면 이김

// 줄 글자: x = 둘 돌, o = 상대 돌·판 밖, . = 빈칸
function isFive(line: string) {
  for (let s = R - 4; s <= R; s++) if (line.slice(s, s + 5) === "xxxxx") return true;
  return false;
}

const put = (line: string, at: number) => line.slice(0, at) + "x" + line.slice(at + 1);

const cache = new Map<string, number>();

/** 가운데에 둔 돌이 이 줄에서 만드는 모양 (depth = 앞으로 더 볼 수) */
function shape(line: string, depth: number): number {
  const key = line + depth;
  const hit = cache.get(key);
  if (hit !== undefined) return hit;
  let result = ONE;
  if (isFive(line)) result = FIVE;
  else {
    let ways = 0;
    let next = 0; // 빈 곳 하나를 더 두었을 때 가장 강한 모양
    for (let e = R - 4; e <= R + 4; e++) {
      if (line[e] !== ".") continue;
      const after = put(line, e);
      if (isFive(after)) ways++;
      else if (depth > 0) next = Math.max(next, shape(after, depth - 1));
    }
    if (ways >= 2) result = OPEN_FOUR;
    else if (ways === 1) result = FOUR;
    else if (next === OPEN_FOUR) result = OPEN_THREE;
    else if (next === FOUR) result = THREE;
    else if (next === OPEN_THREE) result = OPEN_TWO;
    else if (next === THREE) result = TWO;
  }
  cache.set(key, result);
  return result;
}

/** 칸 i 에 color 를 두면 생기는 모양 점수 */
function cellScore(board: Stone[], n: number, i: number, color: Stone) {
  const x0 = i % n;
  const y0 = Math.floor(i / n);
  let total = 0;
  let fours = 0;
  let threes = 0;
  for (const [dx, dy] of DIRS) {
    let line = "";
    for (let k = -R; k <= R; k++) {
      const x = x0 + dx * k;
      const y = y0 + dy * k;
      const s = x < 0 || y < 0 || x >= n || y >= n ? -1 : board[y * n + x];
      line += k === 0 || s === color ? "x" : s === 0 ? "." : "o";
    }
    const sh = shape(line, 2);
    total += SHAPE_SCORE[sh];
    if (sh === FOUR || sh === OPEN_FOUR) fours++;
    else if (sh === OPEN_THREE) threes++;
  }
  if (fours >= 2 || (fours && threes)) total += FOUR_THREE;
  else if (threes >= 2) total += DOUBLE_THREE;
  return total;
}

/** 컴퓨터(me)가 둘 칸 */
export function computerMove(board: Stone[], n: number, me: Stone): number {
  const center = Math.floor((n * n) / 2);
  if (board.every((s) => s === 0)) return center;
  const opp: Stone = me === 1 ? 2 : 1;
  // 둔 돌 둘레 2칸 안의 빈 칸만 본다
  const near = (i: number) => {
    const x0 = i % n;
    const y0 = Math.floor(i / n);
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = x0 + dx;
        const y = y0 + dy;
        if (x >= 0 && y >= 0 && x < n && y < n && board[y * n + x]) return true;
      }
    }
    return false;
  };
  const c = (n - 1) / 2;
  const dist = (i: number) => Math.abs((i % n) - c) + Math.abs(Math.floor(i / n) - c);
  let best = -1;
  let bestScore = -1;
  for (let i = 0; i < board.length; i++) {
    if (board[i] || !near(i)) continue;
    // 공격을 조금 더 쳐준다 — 같은 모양이면 이길 수를 먼저
    const score = cellScore(board, n, i, me) * 1.1 + cellScore(board, n, i, opp);
    const tie = score === bestScore && dist(i) < dist(best);
    if (score > bestScore || tie) {
      best = i;
      bestScore = score;
    }
  }
  return best;
}
