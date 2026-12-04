"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { computerMove, type Stone } from "./ai";
import { Notice } from "@/components/kit/notice";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";


const N = 15;
const GAP = 30; // 칸 간격 (SVG 좌표)
const PAD = 20;
const SIZE = PAD * 2 + GAP * (N - 1);
const STARS = [3, 7, 11]; // 화점

type Mode = "computer" | "two";
const MODES: { key: Mode; label: string }[] = [
  { key: "computer", label: "컴퓨터" },
  { key: "two", label: "2인" },
];
const NAME = ["", "흑", "백"];
const DIRS: [number, number][] = [[1, 0], [0, 1], [1, 1], [1, -1]];

// 방금 둔 돌로 다섯 개 이상 이어졌으면 그 줄의 칸 번호들
function winningLine(board: Stone[], at: number): number[] | null {
  const color = board[at];
  const x0 = at % N;
  const y0 = Math.floor(at / N);
  for (const [dx, dy] of DIRS) {
    const line = [at];
    for (const sign of [1, -1]) {
      for (let k = 1; ; k++) {
        const x = x0 + dx * k * sign;
        const y = y0 + dy * k * sign;
        if (x < 0 || y < 0 || x >= N || y >= N || board[y * N + x] !== color) break;
        line.push(y * N + x);
      }
    }
    if (line.length >= 5) return line;
  }
  return null;
}


export function OmokTool() {
  const [moves, setMoves] = useState<number[]>([]);
  const [mode, setMode] = useState<Mode>("computer");
  const [computer, setComputer] = useState<Stone>(2);
  const [hover, setHover] = useState<number | null>(null);

  const board: Stone[] = Array(N * N).fill(0);
  moves.forEach((m, i) => (board[m] = i % 2 === 0 ? 1 : 2));
  const last = moves.at(-1);
  const win = last === undefined ? null : winningLine(board, last);
  const turn: Stone = moves.length % 2 === 0 ? 1 : 2;
  const full = moves.length === N * N;
  const computerTurn = mode === "computer" && turn === computer && !win && !full;

  // 컴퓨터 차례 — 잠깐 쉬었다 둠
  const computerPlay = useEffectEvent(() => setMoves([...moves, computerMove(board, N, computer)]));
  useEffect(() => {
    if (!computerTurn) return;
    const id = setTimeout(computerPlay, 300);
    return () => clearTimeout(id);
  }, [computerTurn, moves]);

  function place(i: number) {
    if (win || board[i] || computerTurn) return;
    setMoves([...moves, i]);
  }

  // 컴퓨터와 둘 때는 컴퓨터 수와 내 수를 함께 무른다 (컴퓨터가 먼저 둔 첫 수는 남김)
  function undo() {
    if (mode === "two") return setMoves(moves.slice(0, -1));
    const keep = turn === computer ? moves.length - 1 : moves.length - 2;
    setMoves(moves.slice(0, Math.max(keep, computer === 1 ? 1 : 0)));
  }

  function reset(first: "me" | "computer") {
    setMoves([]);
    setComputer(first === "computer" ? 1 : 2);
  }

  const status = win
    ? mode === "two" ? `${NAME[board[last!]]} 승리` : board[last!] === computer ? "컴퓨터 승리" : "승리"
    : full ? "무승부" : computerTurn ? "컴퓨터가 생각하고 있어요." : mode === "two" ? `${NAME[turn]} 차례` : `내 차례 (${NAME[turn]})`;

  const pos = (i: number) => ({ cx: PAD + (i % N) * GAP, cy: PAD + Math.floor(i / N) * GAP });

  return (
      <Section title="게임" action={
          <>
            <Button size="sm" variant="ghost" disabled={!!win || computerTurn || moves.length <= (mode === "computer" && computer === 1 ? 1 : 0)} onClick={undo}>무르기</Button>
            {mode === "computer" && <Button size="sm" variant="ghost" onClick={() => reset("computer")}>컴퓨터 먼저</Button>}
            <Button size="sm" variant={win || full ? "default" : "outline"} onClick={() => reset("me")}>새 게임</Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-inline">
          {MODES.map((m) => (
            <Button key={m.key} size="sm" variant="outline" aria-pressed={mode === m.key} onClick={() => { setMode(m.key); reset("me"); }}>
              {m.label}
            </Button>
          ))}
        </div>
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-group">
          <div className="flex items-center gap-inline text-sm">
            <span className={`h-4 w-4 rounded-full border border-neutral-500 ${turn === 1 ? "bg-neutral-900" : "bg-white"}`} />
            <span className="font-medium" aria-live="polite">{status}</span>
            <span className="ml-auto text-muted-foreground">{moves.length}수</span>
          </div>
          <svg
            viewBox={`0 0 ${SIZE} ${SIZE}`}
            className="w-full touch-manipulation rounded-md border bg-warning-soft select-none"
            role="grid"
            aria-label="오목판"
            onPointerLeave={() => setHover(null)}
          >
            {Array.from({ length: N }, (_, k) => (
              <g key={k} className="stroke-neutral-600" strokeWidth={1}>
                <line x1={PAD} y1={PAD + k * GAP} x2={SIZE - PAD} y2={PAD + k * GAP} />
                <line x1={PAD + k * GAP} y1={PAD} x2={PAD + k * GAP} y2={SIZE - PAD} />
              </g>
            ))}
            {STARS.flatMap((y) => STARS.map((x) => <circle key={`${x}-${y}`} cx={PAD + x * GAP} cy={PAD + y * GAP} r={3} className="fill-neutral-800" />))}
            {board.map((s, i) =>
              s ? (
                <circle key={`s${i}`} {...pos(i)} r={GAP * 0.44} className={s === 1 ? "fill-neutral-900 stroke-neutral-600" : "fill-white stroke-neutral-700"} strokeWidth={1} />
              ) : null,
            )}
            {hover !== null && !board[hover] && !win && !computerTurn && <circle {...pos(hover)} r={GAP * 0.44} className={turn === 1 ? "fill-neutral-900" : "fill-white"} opacity={0.4} />}
            {win?.map((i) => <circle key={`w${i}`} {...pos(i)} r={GAP * 0.18} className="fill-chart-3" />)}
            {last !== undefined && !win && <circle {...pos(last)} r={4} className="fill-danger" />}
            {board.map((_, i) => (
              <rect
                key={`h${i}`}
                x={pos(i).cx - GAP / 2}
                y={pos(i).cy - GAP / 2}
                width={GAP}
                height={GAP}
                fill="transparent"
                role="gridcell"
                aria-label={`${(i % N) + 1}열 ${Math.floor(i / N) + 1}행`}
                className={board[i] || win || computerTurn ? "" : "cursor-pointer"}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
                onClick={() => place(i)}
              />
            ))}
          </svg>
          {win && (
            <Notice variant={mode === "computer" && board[last!] === computer ? "warning" : "info"}>
              {mode === "two" ? `${NAME[board[last!]]}이 ${moves.length}수 만에 이겼어요!` : board[last!] === computer ? `컴퓨터가 ${moves.length}수 만에 이겼어요..` : `${moves.length}수 만에 이겼어요!`}
            </Notice>
          )}
        </div>
      </Section>
    
  );
}
