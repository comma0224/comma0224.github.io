"use client";

import { StatTile } from "@/components/kit/stat-tiles";
import { num } from "@/lib/format";
import { localValue } from "@/lib/local-value";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { GameActions, usePauseOnHide } from "@/components/kit/game-controls";
import { Notice } from "@/components/kit/notice";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";


const COLS = 10;
const ROWS = 20;
const CELL = 24; // 논리 크기 (캔버스 240 × 480)
const bestStore = localValue("falling-blocks:best", 0, (v) => (typeof v === "number" ? v : undefined));
const LINE_SCORE = [0, 100, 300, 500, 800];

type Status = "ready" | "playing" | "paused" | "over";
type Point = [number, number];

// 블록 7종 — k×k 상자 안 칸 위치. 색은 토큰 이름(캔버스)·클래스(다음 블록)
const PIECES: { cells: Point[]; k: number; color: string; bg: string }[] = [
  { cells: [[0, 1], [1, 1], [2, 1], [3, 1]], k: 4, color: "chart-1", bg: "bg-chart-1" },
  { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], k: 2, color: "warning", bg: "bg-warning" },
  { cells: [[1, 0], [0, 1], [1, 1], [2, 1]], k: 3, color: "primary", bg: "bg-primary" },
  { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], k: 3, color: "chart-3", bg: "bg-chart-3" },
  { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], k: 3, color: "danger", bg: "bg-danger" },
  { cells: [[0, 0], [0, 1], [1, 1], [2, 1]], k: 3, color: "chart-2", bg: "bg-chart-2" },
  { cells: [[2, 0], [0, 1], [1, 1], [2, 1]], k: 3, color: "tint", bg: "bg-tint" },
];

interface Piece {
  type: number;
  cells: Point[];
  x: number;
  y: number;
}

interface World {
  board: number[][]; // 0 = 빈 칸, n = 블록 종류 + 1
  piece: Piece;
  bag: number[];
  next: number;
}

// 7개를 섞은 주머니에서 차례로 — 같은 블록만 계속 나오지 않게
function draw(w: Pick<World, "bag">) {
  if (!w.bag.length) w.bag = shuffle([0, 1, 2, 3, 4, 5, 6]);
  return w.bag.shift()!;
}

const spawnPiece = (type: number): Piece => ({ type, cells: PIECES[type].cells, x: Math.floor((COLS - PIECES[type].k) / 2), y: 0 });

// 첫 화면은 빈 판 (렌더 중 난수 금지) — 시작할 때 무작위 블록
function newWorld(random = false): World {
  const w = { board: Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0)), bag: [] as number[] };
  if (!random) return { ...w, piece: { ...spawnPiece(2), y: -5 }, next: 2 };
  const first = draw(w);
  return { ...w, piece: spawnPiece(first), next: draw(w) };
}

const rotate = (cells: Point[], k: number, dir: 1 | -1): Point[] => cells.map(([x, y]) => (dir === 1 ? [k - 1 - y, x] : [y, k - 1 - x]));

function fits(board: number[][], p: Piece) {
  return p.cells.every(([cx, cy]) => {
    const x = p.x + cx;
    const y = p.y + cy;
    return x >= 0 && x < COLS && y < ROWS && (y < 0 || !board[y][x]);
  });
}

function dropY(board: number[][], p: Piece) {
  let y = p.y;
  while (fits(board, { ...p, y: y + 1 })) y++;
  return y;
}

function paint(el: HTMLCanvasElement | null, w: World, showPiece: boolean) {
  const ctx = el?.getContext("2d");
  if (!el || !ctx) return;
  const dpr = window.devicePixelRatio || 1;
  if (el.width !== COLS * CELL * dpr) {
    el.width = COLS * CELL * dpr;
    el.height = ROWS * CELL * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  ctx.fillStyle = color("muted");
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  const block = (x: number, y: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2, 3);
    ctx.fill();
  };
  w.board.forEach((row, y) => row.forEach((v, x) => v && block(x, y, color(PIECES[v - 1].color))));
  if (!showPiece) return;
  const p = w.piece;
  // 떨어질 자리 미리 보기
  const ghost = dropY(w.board, p);
  ctx.strokeStyle = color("border");
  ctx.lineWidth = 1;
  for (const [cx, cy] of p.cells) if (ghost + cy >= 0) ctx.strokeRect((p.x + cx) * CELL + 1.5, (ghost + cy) * CELL + 1.5, CELL - 3, CELL - 3);
  for (const [cx, cy] of p.cells) if (p.y + cy >= 0) block(p.x + cx, p.y + cy, color(PIECES[p.type].color));
}


export function FallingBlocksTool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(newWorld());
  const [status, setStatus] = useState<Status>("ready");
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const best = bestStore.use();
  const [next, setNext] = useState<number | null>(null);

  const level = Math.floor(lines / 10) + 1;
  const speed = Math.max(80, 800 - (level - 1) * 70);
  const render = () => paint(canvas.current, world.current, status !== "ready");

  useEffect(() => {
    const id = setTimeout(() => {
      paint(canvas.current, world.current, false);
    });
    return () => clearTimeout(id);
  }, []);

  function gameOver(final: number) {
    setStatus("over");
    if (final > best) {
      bestStore.set(final);
    }
  }

  // 블록 고정 → 꽉 찬 줄 지우기 → 다음 블록
  function lock(bonus = 0) {
    const w = world.current;
    const p = w.piece;
    for (const [cx, cy] of p.cells) if (p.y + cy >= 0) w.board[p.y + cy][p.x + cx] = p.type + 1;
    const kept = w.board.filter((row) => row.some((v) => !v));
    const cleared = ROWS - kept.length;
    w.board = [...Array.from({ length: cleared }, () => Array<number>(COLS).fill(0)), ...kept];
    const gained = bonus + LINE_SCORE[cleared] * level;
    setScore((s) => s + gained);
    if (cleared) setLines((l) => l + cleared);
    w.piece = spawnPiece(w.next);
    w.next = draw(w);
    setNext(w.next);
    const outside = p.cells.some(([, cy]) => p.y + cy < 0);
    if (outside || !fits(w.board, w.piece)) {
      paint(canvas.current, w, true);
      gameOver(score + gained);
      return;
    }
    paint(canvas.current, w, true);
  }

  function move(dx: number, dy: number) {
    const w = world.current;
    const moved = { ...w.piece, x: w.piece.x + dx, y: w.piece.y + dy };
    if (!fits(w.board, moved)) return false;
    w.piece = moved;
    render();
    return true;
  }

  // 돌렸을 때 벽·블록에 걸리면 옆으로 조금 밀어 봄
  function turn(dir: 1 | -1) {
    const w = world.current;
    const { k } = PIECES[w.piece.type];
    if (k === 2) return;
    const cells = rotate(w.piece.cells, k, dir);
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]]) {
      const p = { ...w.piece, cells, x: w.piece.x + dx, y: w.piece.y + dy };
      if (fits(w.board, p)) {
        w.piece = p;
        return render();
      }
    }
  }

  function hardDrop() {
    const w = world.current;
    const y = dropY(w.board, w.piece);
    const bonus = (y - w.piece.y) * 2;
    w.piece = { ...w.piece, y };
    lock(bonus);
  }

  const tick = useEffectEvent(() => {
    if (!move(0, 1)) lock();
  });

  useEffect(() => {
    if (status !== "playing") return;
    const id = setInterval(tick, speed);
    return () => clearInterval(id);
  }, [status, speed]);

  usePauseOnHide(setStatus);

  function start() {
    world.current = newWorld(true);
    setScore(0);
    setLines(0);
    setNext(world.current.next);
    setStatus("playing");
    paint(canvas.current, world.current, true);
  }

  // 조작 — 진행 중일 때만
  function act(action: "left" | "right" | "down" | "cw" | "ccw" | "drop") {
    if (status !== "playing") return;
    if (action === "left") move(-1, 0);
    else if (action === "right") move(1, 0);
    else if (action === "down") {
      if (move(0, 1)) setScore((s) => s + 1);
    } else if (action === "cw") turn(1);
    else if (action === "ccw") turn(-1);
    else hardDrop();
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const keys: Record<string, Parameters<typeof act>[0]> = {
      ArrowLeft: "left", ArrowRight: "right", ArrowDown: "down", ArrowUp: "cw", KeyX: "cw", KeyZ: "ccw", Space: "drop",
    };
    if (e.code === "KeyP" || (e.code === "Space" && status !== "playing")) {
      e.preventDefault();
      if (status === "playing") setStatus("paused");
      else if (status === "paused") setStatus("playing");
      else if (e.code === "Space") start();
      return;
    }
    const action = keys[e.code];
    if (!action) return;
    e.preventDefault();
    if (action === "drop" && e.repeat) return;
    act(action);
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const nextPiece = next === null ? null : PIECES[next];

  return (
      <Section title="게임" action={<GameActions status={status} setStatus={setStatus} onStart={start} />}
      >
        <div className="mx-auto flex w-full max-w-[400px] flex-col gap-group">
          <div className="flex gap-group">
            <div className="relative w-[240px] max-w-[65%] shrink-0">
              <canvas ref={canvas} role="img" aria-label="블록 쌓기 판" className="aspect-[1/2] w-full touch-none rounded-md border" />
              {status !== "playing" && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-inline">
                  <span className="rounded-md bg-background px-group py-inline text-center text-sm font-medium border">
                    {status === "ready" ? "시작을 눌러 주세요" : status === "paused" ? "멈춤" : `끝! ${num(score)}점`}
                  </span>
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-inline">
              <StatTile label="다음" className="flex-none">
                <div className="grid grid-cols-4 grid-rows-2 gap-tight">
                  {Array.from({ length: 8 }, (_, i) => {
                    const on = nextPiece?.cells.some(([x, y]) => x === i % 4 && y === Math.floor(i / 4) - (nextPiece.k === 4 ? -1 : 0));
                    return <span key={i} className={cn("h-[18px] w-[18px] rounded-md", on ? nextPiece!.bg : "bg-transparent")} />;
                  })}
                </div>
              </StatTile>
              {([["점수", score], ["줄", lines], ["단계", level], ["최고", best]] as const).map(([label, value]) => (
                <StatTile key={label} label={label} className="flex-none">{num(value)}</StatTile>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-5 gap-inline">
            {([["left", "◀", "왼쪽"], ["cw", "⟳", "돌리기"], ["right", "▶", "오른쪽"], ["down", "▼", "아래로"], ["drop", "⤓", "떨어뜨리기"]] as const).map(([action, icon, label]) => (
              <Button key={action} variant="outline" title={label} aria-label={label} onClick={() => act(action)}>{icon}</Button>
            ))}
          </div>
          {status === "over" && score >= best && score > 0 && <Notice variant="info">최고 점수예요! {num(score)}점</Notice>}
        </div>
      </Section>
    
  );
}
