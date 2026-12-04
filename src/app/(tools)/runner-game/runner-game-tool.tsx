"use client";

import { localValue } from "@/lib/local-value";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { GameActions, usePauseOnHide } from "@/components/kit/game-controls";
import { Notice } from "@/components/kit/notice";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { randomIndex } from "@/lib/random";


// 판 크기(논리 좌표) — 캔버스는 화면 폭에 맞춰 늘어남
const W = 600;
const H = 200;
const GROUND = 170;
const PLAYER = { x: 50, w: 24, h: 32 };
const GRAVITY = 2400; // px/s²
const JUMP = 760; // px/s
const START_SPEED = 320; // px/s
const MAX_SPEED = 720;
const bestStore = localValue("runner-game:best", 0, (v) => (typeof v === "number" ? v : undefined));

type Status = "ready" | "playing" | "paused" | "over";

interface Obstacle {
  x: number;
  w: number;
  h: number;
}

interface World {
  y: number; // 플레이어 발 위치 (GROUND 가 땅)
  vy: number;
  obstacles: Obstacle[];
  distance: number;
}

const newWorld = (): World => ({ y: GROUND, vy: 0, obstacles: [], distance: 0 });
const speedOf = (w: World) => Math.min(MAX_SPEED, START_SPEED + w.distance / 40);
const scoreOf = (w: World) => Math.floor(w.distance / 10);

// 장애물 — 높이·폭·간격을 무작위로, 빠를수록 간격도 넓게
function spawn(w: World) {
  const last = w.obstacles.at(-1);
  const gap = speedOf(w) * 0.7 + randomIndex(260);
  if (last && last.x > W - gap) return;
  const wide = randomIndex(3) === 0;
  w.obstacles.push({ x: W + 10, w: wide ? 36 : 16 + randomIndex(10), h: 22 + randomIndex(wide ? 12 : 26) });
}

function paint(el: HTMLCanvasElement | null, w: World) {
  const ctx = el?.getContext("2d");
  if (!el || !ctx) return;
  const scale = (el.clientWidth || W) / W;
  const dpr = window.devicePixelRatio || 1;
  if (el.width !== Math.round(W * scale * dpr)) {
    el.width = Math.round(W * scale * dpr);
    el.height = Math.round(H * scale * dpr);
  }
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  const css = getComputedStyle(document.documentElement);
  const color = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  ctx.fillStyle = color("muted");
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = color("border");
  ctx.fillRect(0, GROUND, W, 2);
  // 땅 무늬 — 달리는 느낌
  ctx.fillStyle = color("border");
  for (let x = -(w.distance % 40); x < W; x += 40) ctx.fillRect(x, GROUND + 10, 12, 2);
  ctx.fillStyle = color("foreground");
  for (const o of w.obstacles) {
    ctx.beginPath();
    ctx.roundRect(o.x, GROUND - o.h, o.w, o.h, 3);
    ctx.fill();
  }
  ctx.fillStyle = color("primary");
  ctx.beginPath();
  ctx.roundRect(PLAYER.x, w.y - PLAYER.h, PLAYER.w, PLAYER.h, 4);
  ctx.fill();
}

export function RunnerGameTool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(newWorld());
  const [status, setStatus] = useState<Status>("ready");
  const [score, setScore] = useState(0);
  const best = bestStore.use();

  useEffect(() => {
    const id = setTimeout(() => {
      paint(canvas.current, world.current);
    });
    const onResize = () => paint(canvas.current, world.current);
    window.addEventListener("resize", onResize);
    return () => {
      clearTimeout(id);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // 한 프레임 — dt 초만큼 움직이고 부딪혔는지 확인
  const step = useEffectEvent((dt: number) => {
    const w = world.current;
    const speed = speedOf(w);
    w.distance += speed * dt;
    w.vy += GRAVITY * dt;
    w.y = Math.min(GROUND, w.y + w.vy * dt);
    if (w.y === GROUND) w.vy = 0;
    w.obstacles = w.obstacles.map((o) => ({ ...o, x: o.x - speed * dt })).filter((o) => o.x + o.w > 0);
    spawn(w);
    // 모서리는 조금 봐줌 (4px)
    const hit = w.obstacles.some((o) => PLAYER.x + PLAYER.w - 4 > o.x && PLAYER.x + 4 < o.x + o.w && w.y - 4 > GROUND - o.h);
    const s = scoreOf(w);
    setScore(s);
    paint(canvas.current, w);
    if (hit) {
      setStatus("over");
      if (s > best) {
        bestStore.set(s);
      }
    }
  });

  useEffect(() => {
    if (status !== "playing") return;
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      step(Math.min(0.05, (now - last) / 1000));
      last = now;
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [status]);

  usePauseOnHide(setStatus);

  function start() {
    world.current = newWorld();
    setScore(0);
    setStatus("playing");
  }

  function jump() {
    if (status === "ready" || status === "over") return start();
    if (status === "paused") return setStatus("playing");
    const w = world.current;
    if (w.y === GROUND) w.vy = -JUMP;
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select, button")) return;
    if (e.code === "KeyP") return setStatus((s) => (s === "playing" ? "paused" : s === "paused" ? "playing" : s));
    if (!["Space", "ArrowUp", "KeyW"].includes(e.code) || e.repeat) return;
    e.preventDefault();
    jump();
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
      <Section title="게임" action={<GameActions status={status} setStatus={setStatus} onStart={start} />}
      >
        <div className="mx-auto flex w-full max-w-[600px] flex-col gap-group">
          <StatTiles items={[["점수", score], ["최고", best]]} />
          <div className="relative">
            <canvas
              ref={canvas}
              role="img"
              aria-label="달리기 판"
              className="aspect-[3/1] w-full touch-none rounded-md border"
              onPointerDown={(e) => {
                e.preventDefault();
                jump();
              }}
            />
            {status !== "playing" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="rounded-md bg-background px-group py-inline text-sm font-medium border">
                  {status === "ready" ? "Space 나 판을 눌러 시작해요" : status === "paused" ? "멈춤 — 판을 누르면 계속해요" : `끝! ${score}점`}
                </span>
              </div>
            )}
          </div>
          {status === "over" && score >= best && score > 0 && <Notice variant="info">최고 점수예요! {score}점</Notice>}
        </div>
      </Section>
    
  );
}
