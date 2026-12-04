"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BoardMessage, GameActions, tokenColor, usePauseOnHide } from "@/components/kit/game-controls";
import { Notice } from "@/components/kit/notice";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { localValue } from "@/lib/local-value";
import { randomIndex } from "@/lib/random";

const N = 20; // 칸 수 (가로·세로)
const SIZE = 400; // 캔버스 CSS 크기
const START_MS = 150;
const MIN_MS = 70;

type Dir = "up" | "down" | "left" | "right";
type Status = "ready" | "playing" | "paused" | "over";
type Point = [number, number];

const bestStore = localValue("snake:best", 0, (v) => (typeof v === "number" ? v : undefined));
const DELTA: Record<Dir, Point> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };
const KEYS: Record<string, Dir> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
};
const PAD: [Dir | null, string][] = [[null, ""], ["up", "▲"], [null, ""], ["left", "◀"], ["down", "▼"], ["right", "▶"]];
const PAD_LABEL: Record<Dir, string> = { up: "위", down: "아래", left: "왼쪽", right: "오른쪽" };

interface World {
  snake: Point[]; // 머리가 0번
  dir: Dir;
  queue: Dir[]; // 한 칸 가기 전에 여러 번 누른 방향
  food: Point;
}

function placeFood(snake: Point[]): Point {
  const free: Point[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!snake.some(([sx, sy]) => sx === x && sy === y)) free.push([x, y]);
  return free[randomIndex(free.length)];
}

// 첫 판의 먹이는 고정 (렌더 중 난수 금지), 시작할 때 무작위로 다시 놓음
function newWorld(random = false): World {
  const snake: Point[] = [[8, 10], [7, 10], [6, 10]];
  return { snake, dir: "right", queue: [], food: random ? placeFood(snake) : [14, 10] };
}

function paint(el: HTMLCanvasElement | null, w: World) {
  const ctx = el?.getContext("2d");
  if (!el || !ctx) return;
  const dpr = window.devicePixelRatio || 1;
  if (el.width !== SIZE * dpr) {
    el.width = SIZE * dpr;
    el.height = SIZE * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const color = tokenColor();
  const cell = SIZE / N;
  ctx.fillStyle = color("muted");
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = color("danger");
  ctx.beginPath();
  ctx.arc((w.food[0] + 0.5) * cell, (w.food[1] + 0.5) * cell, cell * 0.38, 0, Math.PI * 2);
  ctx.fill();
  w.snake.forEach(([x, y], i) => {
    ctx.fillStyle = color(i === 0 ? "primary-text" : "primary");
    ctx.beginPath();
    ctx.roundRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2, 4);
    ctx.fill();
  });
}

export function SnakeTool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(newWorld());
  const touch = useRef<Point | null>(null);
  const [status, setStatus] = useState<Status>("ready");
  const [score, setScore] = useState(0);
  const best = bestStore.use();
  const draw = () => paint(canvas.current, world.current);
  const speed = Math.max(MIN_MS, START_MS - score * 3);

  useEffect(() => {
    const id = setTimeout(() => paint(canvas.current, world.current));
    return () => clearTimeout(id);
  }, []);

  const step = useEffectEvent(() => {
    const w = world.current;
    const next = w.queue.shift();
    if (next) w.dir = next;
    const [dx, dy] = DELTA[w.dir];
    const head: Point = [w.snake[0][0] + dx, w.snake[0][1] + dy];
    const eat = head[0] === w.food[0] && head[1] === w.food[1];
    // 꼬리는 이번에 빠지므로 먹지 않을 때는 꼬리 칸으로 가도 됨
    const body = eat ? w.snake : w.snake.slice(0, -1);
    if (head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N || body.some(([x, y]) => x === head[0] && y === head[1])) {
      setStatus("over");
      if (score > best) bestStore.set(score);
      return;
    }
    w.snake = [head, ...body];
    if (eat) {
      setScore((s) => s + 1);
      if (w.snake.length < N * N) w.food = placeFood(w.snake);
    }
    draw();
  });

  useEffect(() => {
    if (status !== "playing") return;
    const id = setInterval(step, speed);
    return () => clearInterval(id);
  }, [status, speed]);

  usePauseOnHide(setStatus);

  function start() {
    world.current = newWorld(true);
    setScore(0);
    setStatus("playing");
    draw();
  }

  function turn(dir: Dir) {
    if (status === "ready" || status === "over") return start();
    if (status === "paused") setStatus("playing");
    const w = world.current;
    const last = w.queue.at(-1) ?? w.dir;
    if (dir !== last && dir !== OPPOSITE[last] && w.queue.length < 3) w.queue.push(dir);
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (status === "playing") setStatus("paused");
      else if (status === "paused") setStatus("playing");
      else start();
      return;
    }
    const dir = KEYS[e.code];
    if (!dir || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    turn(dir);
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <Section title="게임" action={<GameActions status={status} setStatus={setStatus} onStart={start} />}>
      <div className="mx-auto flex w-full max-w-[400px] flex-col gap-group">
        <StatTiles items={[["점수", score], ["최고", best]]} />
        <div className="relative">
          <canvas
            ref={canvas}
            role="img"
            aria-label="스네이크 판"
            className="aspect-square w-full touch-none rounded-md border"
            onPointerDown={(e) => (touch.current = [e.clientX, e.clientY])}
            onPointerUp={(e) => {
              if (!touch.current) return;
              const dx = e.clientX - touch.current[0];
              const dy = e.clientY - touch.current[1];
              touch.current = null;
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
                if (status === "paused") setStatus("playing");
                else if (status !== "playing") start();
                return;
              }
              turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
            }}
          />
          {status !== "playing" && <BoardMessage>{status === "ready" ? "판을 누르거나 Space" : status === "paused" ? "멈춤" : `끝! ${score}점`}</BoardMessage>}
        </div>
        <div className="grid grid-cols-3 gap-inline md:hidden">
          {PAD.map(([dir, arrow], i) => (dir ? <Button key={i} variant="outline" title={PAD_LABEL[dir]} aria-label={PAD_LABEL[dir]} onClick={() => turn(dir)}>{arrow}</Button> : <span key={i} />))}
        </div>
        {status === "over" && score >= best && score > 0 && <Notice variant="info">최고 점수예요! {score}점</Notice>}
      </div>
    </Section>
  );
}
