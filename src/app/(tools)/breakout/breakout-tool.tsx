"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { BoardMessage, GameActions, tokenColor, usePauseOnHide } from "@/components/kit/game-controls";
import { Notice } from "@/components/kit/notice";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { localValue } from "@/lib/local-value";


const W = 480;
const H = 360;
const COLS = 8;
const ROWS = 5;
const BRICK_H = 16;
const BRICK_GAP = 4;
const BRICK_TOP = 40;
const PADDLE_W = 80;
const PADDLE_H = 10;
const PADDLE_Y = H - 24;
const BALL_R = 6;
const SPEED = 300; // px/초
const LIVES = 3;
const bestStore = localValue("breakout:best", 0, (v) => (typeof v === "number" ? v : undefined));
// 줄마다 색 (위가 점수 높음)
const ROW_COLORS = ["danger", "warning", "chart-3", "info", "primary"];

type Status = "ready" | "playing" | "paused" | "over" | "won";

interface World {
  paddle: number; // 가운데 x
  ball: { x: number; y: number; vx: number; vy: number; stuck: boolean };
  bricks: boolean[];
  keys: { left: boolean; right: boolean };
}

const brickW = (W - BRICK_GAP * (COLS + 1)) / COLS;
const brickRect = (i: number) => ({ x: BRICK_GAP + (i % COLS) * (brickW + BRICK_GAP), y: BRICK_TOP + Math.floor(i / COLS) * (BRICK_H + BRICK_GAP) });

const newBall = (paddle: number) => ({ x: paddle, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true });
const newWorld = (): World => ({ paddle: W / 2, ball: newBall(W / 2), bricks: Array(COLS * ROWS).fill(true), keys: { left: false, right: false } });

// 판 그리기 — 상태는 ref 에 있어 어디서 불러도 같음
function paint(el: HTMLCanvasElement | null, w: World) {
  const ctx = el?.getContext("2d");
  if (!el || !ctx) return;
  const dpr = window.devicePixelRatio || 1;
  if (el.width !== W * dpr) {
    el.width = W * dpr;
    el.height = H * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const color = tokenColor();
  ctx.fillStyle = color("muted");
  ctx.fillRect(0, 0, W, H);
  const { bricks, paddle, ball } = w;
  bricks.forEach((alive, i) => {
    if (!alive) return;
    const r = brickRect(i);
    ctx.fillStyle = color(ROW_COLORS[Math.floor(i / COLS)]);
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, brickW, BRICK_H, 3);
    ctx.fill();
  });
  ctx.fillStyle = color("muted-foreground");
  ctx.beginPath();
  ctx.roundRect(paddle - PADDLE_W / 2, PADDLE_Y, PADDLE_W, PADDLE_H, 4);
  ctx.fill();
  ctx.fillStyle = color("foreground");
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
}

export function BreakoutTool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World>(newWorld());
  const draw = () => paint(canvas.current, world.current);
  const [status, setStatus] = useState<Status>("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const best = bestStore.use();


  useEffect(() => {
    const id = setTimeout(() => paint(canvas.current, world.current));
    return () => clearTimeout(id);
  }, []);

  const saveBest = (s: number) => {
    if (s > best) bestStore.set(s);
  };

  const launch = () => {
    const b = world.current.ball;
    if (!b.stuck) return;
    const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 0.8;
    b.vx = Math.cos(angle) * SPEED;
    b.vy = Math.sin(angle) * SPEED;
    b.stuck = false;
  };

  // 한 프레임 — dt 초만큼 움직이고 부딪힘 처리
  const tick = useEffectEvent((dt: number) => {
    const w = world.current;
    const move = (w.keys.right ? 1 : 0) - (w.keys.left ? 1 : 0);
    w.paddle = Math.min(W - PADDLE_W / 2, Math.max(PADDLE_W / 2, w.paddle + move * 420 * dt));
    const b = w.ball;
    if (b.stuck) {
      b.x = w.paddle;
      return draw();
    }
    // 빠른 공이 벽돌을 뚫지 않게 잘게 나눠 움직임
    const steps = Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 4);
    let gained = 0;
    for (let s = 0; s < steps; s++) {
      b.x += (b.vx * dt) / steps;
      b.y += (b.vy * dt) / steps;
      if (b.x < BALL_R) {
        b.x = BALL_R;
        b.vx = Math.abs(b.vx);
      }
      if (b.x > W - BALL_R) {
        b.x = W - BALL_R;
        b.vx = -Math.abs(b.vx);
      }
      if (b.y < BALL_R) {
        b.y = BALL_R;
        b.vy = Math.abs(b.vy);
      }
      // 막대 — 맞은 위치에 따라 튕기는 각도가 달라짐
      if (b.vy > 0 && b.y + BALL_R >= PADDLE_Y && b.y + BALL_R <= PADDLE_Y + PADDLE_H + 6 && Math.abs(b.x - w.paddle) <= PADDLE_W / 2 + BALL_R) {
        const hit = (b.x - w.paddle) / (PADDLE_W / 2);
        const angle = -Math.PI / 2 + Math.max(-1, Math.min(1, hit)) * 1.05;
        const speed = Math.hypot(b.vx, b.vy);
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.y = PADDLE_Y - BALL_R;
      }
      for (let i = 0; i < w.bricks.length; i++) {
        if (!w.bricks[i]) continue;
        const r = brickRect(i);
        if (b.x + BALL_R < r.x || b.x - BALL_R > r.x + brickW || b.y + BALL_R < r.y || b.y - BALL_R > r.y + BRICK_H) continue;
        w.bricks[i] = false;
        gained += ROWS - Math.floor(i / COLS);
        // 겹친 깊이가 얕은 쪽으로 튕김
        const overlapX = Math.min(b.x + BALL_R - r.x, r.x + brickW - (b.x - BALL_R));
        const overlapY = Math.min(b.y + BALL_R - r.y, r.y + BRICK_H - (b.y - BALL_R));
        if (overlapX < overlapY) b.vx = -b.vx;
        else b.vy = -b.vy;
        // 조금씩 빨라짐
        b.vx *= 1.01;
        b.vy *= 1.01;
        break;
      }
    }
    if (gained) {
      const next = score + gained;
      setScore(next);
      if (w.bricks.every((x) => !x)) {
        saveBest(next);
        setStatus("won");
      }
    }
    if (b.y - BALL_R > H) {
      if (lives <= 1) {
        setLives(0);
        saveBest(score + gained);
        setStatus("over");
      } else {
        setLives(lives - 1);
        w.ball = newBall(w.paddle);
      }
    }
    draw();
  });

  useEffect(() => {
    if (status !== "playing") return;
    let last = performance.now();
    let id = requestAnimationFrame(function frame(t) {
      tick(Math.min(0.033, (t - last) / 1000));
      last = t;
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [status]);

  usePauseOnHide(setStatus);

  function start() {
    world.current = newWorld();
    setScore(0);
    setLives(LIVES);
    setStatus("playing");
    launch();
  }

  // 판 누르기 — 준비·끝이면 새 게임, 멈춤이면 계속, 공이 붙어 있으면 출발
  function press() {
    if (status === "ready" || status === "over" || status === "won") return start();
    if (status === "paused") return setStatus("playing");
    launch();
  }

  const onKey = useEffectEvent((e: KeyboardEvent, down: boolean) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const k = world.current.keys;
    if (e.code === "ArrowLeft" || e.code === "KeyA") k.left = down;
    else if (e.code === "ArrowRight" || e.code === "KeyD") k.right = down;
    else if (e.code === "Space" && down) {
      if (status === "playing" && !world.current.ball.stuck) setStatus("paused");
      else press();
    } else return;
    e.preventDefault();
  });

  useEffect(() => {
    const down = (e: KeyboardEvent) => onKey(e, true);
    const up = (e: KeyboardEvent) => onKey(e, false);
    // 누른 채 다른 창·탭으로 가면 keyup 이 오지 않아 돌아왔을 때 막대가 혼자 감
    const release = () => (world.current.keys = { left: false, right: false });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", release);
    };
  }, []);

  return (
      <Section title="게임" action={<GameActions status={status} setStatus={setStatus} onStart={start} />}
      >
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-group">
          <StatTiles items={[["점수", score], ["목숨", "●".repeat(lives) || "-"], ["최고", best]]} />
          <div className="relative">
            <canvas
              ref={canvas}
              role="img"
              aria-label="벽돌깨기 판"
              className="aspect-[4/3] w-full touch-none rounded-md border"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                world.current.paddle = Math.min(W - PADDLE_W / 2, Math.max(PADDLE_W / 2, ((e.clientX - rect.left) / rect.width) * W));
                if (world.current.ball.stuck && status !== "playing") draw();
              }}
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                world.current.paddle = Math.min(W - PADDLE_W / 2, Math.max(PADDLE_W / 2, ((e.clientX - rect.left) / rect.width) * W));
                press();
              }}
            />
            {status !== "playing" && <BoardMessage>{status === "ready" ? "판을 누르거나 Space" : status === "paused" ? "멈춤" : status === "won" ? `모두 깼어요! ${score}점` : `끝! ${score}점`}</BoardMessage>}
          </div>
          {status === "won" && <Notice variant="info">벽돌을 모두 깼어요! {score}점</Notice>}
        </div>
      </Section>
    
  );
}
