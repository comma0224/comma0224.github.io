"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { randomIndex } from "@/lib/random";
import { cn } from "@/lib/utils";


type Cell = "X" | "O" | null;
type Mode = "easy" | "hard" | "two";

const MODES: { key: Mode; label: string }[] = [
  { key: "easy", label: "컴퓨터 (쉬움)" },
  { key: "hard", label: "컴퓨터 (어려움)" },
  { key: "two", label: "2인" },
];

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const EMPTY: Cell[] = Array(9).fill(null);

function winnerOf(board: Cell[]) {
  const line = LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
  return line ? { mark: board[line[0]]!, line } : null;
}

// 끝까지 따져 보는 minimax — 9칸이라 바로 끝남. 빨리 이기고 늦게 지는 수를 고름
function minimax(board: Cell[], turn: "X" | "O", me: "X" | "O", depth = 0): number {
  const win = winnerOf(board);
  if (win) return win.mark === me ? 10 - depth : depth - 10;
  if (board.every(Boolean)) return 0;
  const scores = board.flatMap((c, i) => (c ? [] : [minimax(board.with(i, turn), turn === "X" ? "O" : "X", me, depth + 1)]));
  return turn === me ? Math.max(...scores) : Math.min(...scores);
}

function computerMove(board: Cell[], me: "X" | "O", mode: Mode) {
  const free = board.flatMap((c, i) => (c ? [] : [i]));
  if (mode === "easy") return free[randomIndex(free.length)];
  const scored = free.map((i) => ({ i, score: minimax(board.with(i, me), me === "X" ? "O" : "X", me, 1) }));
  const best = Math.max(...scored.map((s) => s.score));
  const choices = scored.filter((s) => s.score === best);
  return choices[randomIndex(choices.length)].i;
}

export function TicTacToeTool() {
  const [mode, setMode] = useState<Mode>("hard");
  const [board, setBoard] = useState<Cell[]>(EMPTY);
  const [computer, setComputer] = useState<"X" | "O">("O");
  // 컴퓨터와 둘 때는 나·컴퓨터로 센다 — 표(X·O)로 세면 "컴퓨터 먼저"로 바꿀 때 내 승수가 컴퓨터 칸으로 넘어감
  const [score, setScore] = useState<Record<string, number>>({});

  const win = winnerOf(board);
  const full = board.every(Boolean);
  const over = Boolean(win) || full;
  const turn: "X" | "O" = board.filter(Boolean).length % 2 ? "O" : "X";
  const computerTurn = mode !== "two" && turn === computer && !over;

  const side = (mark: "X" | "O") => (mode === "two" ? mark : mark === computer ? "computer" : "me");

  // 놓은 판 반영 — 끝났으면 점수도
  function commit(next: Cell[]) {
    setBoard(next);
    const w = winnerOf(next);
    const key = w ? side(w.mark) : next.every(Boolean) ? "draw" : null;
    if (key) setScore((s) => ({ ...s, [key]: (s[key] ?? 0) + 1 }));
  }

  // 컴퓨터 차례 — 잠깐 쉬었다 둠
  const computerPlay = useEffectEvent(() => commit(board.with(computerMove(board, computer, mode), computer)));
  useEffect(() => {
    if (!computerTurn) return;
    const id = setTimeout(computerPlay, 400);
    return () => clearTimeout(id);
  }, [computerTurn, board]);

  function play(i: number) {
    if (board[i] || over || computerTurn) return;
    commit(board.with(i, turn));
  }

  function reset(first: "me" | "computer") {
    setBoard(EMPTY);
    setComputer(first === "computer" ? "X" : "O");
  }

  const status = win
    ? mode === "two" ? `${win.mark} 가 이겼어요!` : win.mark === computer ? "컴퓨터가 이겼어요.." : "이겼어요!"
    : full ? "비겼어요." : computerTurn ? "컴퓨터가 생각하고 있어요." : `${turn} 차례예요.`;
  const label = (mark: "X" | "O") => (mode === "two" ? mark : mark === computer ? `컴퓨터 (${mark})` : `나 (${mark})`);
  const tile = (mark: "X" | "O"): [string, number] => [label(mark), score[side(mark)] ?? 0];

  return (
      <Section title="게임" action={
          <>
            {mode !== "two" && <Button size="sm" variant="ghost" onClick={() => reset("computer")}>컴퓨터 먼저</Button>}
            <Button size="sm" variant={over ? "default" : "outline"} onClick={() => reset("me")}>새 게임</Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-inline">
          {MODES.map((m) => (
            <Button
              key={m.key}
              size="sm"
              variant="outline"
              aria-pressed={mode === m.key}
              onClick={() => {
                setMode(m.key);
                setScore({});
                reset("me");
              }}
            >
              {m.label}
            </Button>
          ))}
        </div>
        <div className="mx-auto flex w-full max-w-[320px] flex-col gap-group">
          <StatTiles items={[tile("X"), ["무승부", score.draw ?? 0], tile("O")]} />
          <p className="text-center text-sm font-medium" aria-live="polite">{status}</p>
          <div className="grid grid-cols-3 gap-inline">
            {board.map((cell, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${Math.floor(i / 3) + 1}행 ${(i % 3) + 1}열 ${cell ?? "빈 칸"}`}
                disabled={Boolean(cell) || over || computerTurn}
                onClick={() => play(i)}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-md border text-4xl font-bold transition-colors enabled:cursor-pointer enabled:hover:bg-muted",
                  cell === "X" ? "text-primary-text" : "text-danger",
                  win?.line.includes(i) && "bg-primary-soft",
                )}
              >
                {cell}
              </button>
            ))}
          </div>
        </div>
      </Section>
    
  );
}
