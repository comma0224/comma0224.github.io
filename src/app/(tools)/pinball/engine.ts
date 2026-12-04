// 핀볼 물리(matter.js)와 그리기 — 세로로 긴 판(1260 × 3960)에 공을 떨어뜨려 아래 출구에 도착한 순서를 기록

import Matter from "matter-js";
import { MAP, WARP_Y, ZONES } from "./map";

const { Bodies, Body, Composite, Engine, Events } = Matter;

export const W = 1260;
export const H = 3960;
const BALL_R = 24;
const BAR = 18; // 막대 두께
const FUNNEL_TOP = H - 200;
const GATE_W = 90;
const GATE_X = W / 2 - GATE_W / 2;
const GOAL_Y = H - 18;
const STEP = 1000 / 60;
const KICK = 13; // 범퍼가 튕겨내는 속도
const SKILL_CHANCE = 1 / (60 * 7); // 공마다 평균 7초에 한 번
const SKILL_POWER = 11;
const CLIMAX_Y = H - 480; // 이 아래로 들어오면 결승 직전

export interface BallInfo {
  name: string;
  color: string;
  x: number;
  y: number;
}

interface Ball {
  body: Matter.Body;
  info: BallInfo;
  /** 가장 많이 내려간 y 와 그 뒤로 지난 단계 수 — 오래 못 내려가면 걸린 것 */
  lowest: number;
  stuck: number;
  /** 역전 구멍은 공마다 한 번만 */
  warped: boolean;
  pendingWarp: boolean;
  /** 마지막 스킬 시각(ms) — 그림 효과용 */
  skillAt: number;
}

export interface Colors {
  board: string;
  wall: string;
  bar: string;
  spin: string;
  bumper: string;
  bumperHit: string;
  hole: string;
  label: string;
  text: string;
  accent: string;
}

export interface Sim {
  engine: Matter.Engine;
  balls: Ball[];
  spins: { body: Matter.Body; speed: number; x: number; y: number }[];
  sliders: { body: Matter.Body; x: number; y: number; amp: number; period: number }[];
  bumpers: { body: Matter.Body; hitAt: number }[];
  warps: Matter.Body[];
  statics: Matter.Body[];
  skills: boolean;
  carry: number;
  /** 지난 시간(ms) */
  time: number;
}

interface StepResult {
  arrived: BallInfo[];
  /** 역전 구멍에 빠진 공 이름 */
  warped: string[];
}

// 이 시간이 지나도 남은 공은 지금 높이 순서로 도착 처리 (끝없이 걸려 있는 일이 없게)
const TIME_LIMIT = 180_000;

// 출발 자리 — 가로로 고르게, 한 줄에 다 안 들어가면 여러 줄
export function startPositions<T extends { name: string; color: string }>(list: T[]): BallInfo[] {
  const margin = W * 0.12;
  const perRow = Math.max(1, Math.floor((W - margin * 2) / (BALL_R * 2.6)));
  return list.map((b, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, list.length - row * perRow);
    const col = i % perRow;
    return { ...b, x: inRow === 1 ? W / 2 : margin + ((W - margin * 2) * col) / (inRow - 1), y: 40 + row * BALL_R * 2.6 };
  });
}

export function createSim(balls: BallInfo[], skills: boolean): Sim {
  // 중력 0.3·공 마찰 0.005 일 때는 비탈에서 공이 기어(초당 44px) 경기가 대부분 3분 제한에 걸려 높이로 순위가 났다 —
  // 공 마찰 0(구르지 않고 미끄러짐) + 중력 0.6 이면 6명 평균 95초, 20명 110초, 제한에 안 걸림(모의 2026-10-22)
  const engine = Engine.create({ gravity: { x: 0, y: 0.6 } });
  const wall = (x: number, y: number, w: number, h: number, angle = 0) =>
    Bodies.rectangle(x, y, w, h, { isStatic: true, angle, restitution: 0.3, friction: 0.05 });
  const statics: Matter.Body[] = [wall(W / 2, -25, W, 50), wall(-25, H / 2, 50, H), wall(W + 25, H / 2, 50, H)];
  // 아래 깔때기 — 양쪽에서 가운데 출구로
  for (const [x1, x2] of [[0, GATE_X], [W, GATE_X + GATE_W]]) {
    const len = Math.hypot(x2 - x1, H - FUNNEL_TOP);
    statics.push(wall((x1 + x2) / 2, (FUNNEL_TOP + H) / 2, len, 30, Math.atan2(H - FUNNEL_TOP, x2 - x1)));
  }
  const sim: Sim = { engine, balls: [], spins: [], sliders: [], bumpers: [], warps: [], statics, skills, carry: 0, time: 0 };
  for (const item of MAP) {
    const [kind, x, y] = item;
    if (kind === "dot") statics.push(Bodies.circle(x, y, item[3], { isStatic: true, restitution: 0.65, friction: 0.01 }));
    else if (kind === "bar") statics.push(Bodies.rectangle(x, y, item[3], BAR, { isStatic: true, angle: (item[4] * Math.PI) / 180, restitution: 0.4, friction: 0.01 }));
    else if (kind === "spin") sim.spins.push({ body: Bodies.rectangle(x, y, item[3], BAR, { isStatic: true, restitution: 0.98, friction: 0 }), speed: item[4], x, y });
    else if (kind === "bumper") sim.bumpers.push({ body: Bodies.circle(x, y, item[3], { isStatic: true, restitution: 1, friction: 0 }), hitAt: -Infinity });
    else if (kind === "warp") sim.warps.push(Bodies.circle(x, y, item[3], { isStatic: true, isSensor: true }));
    else sim.sliders.push({ body: Bodies.rectangle(x, y, item[3], BAR, { isStatic: true, restitution: 0.6, friction: 0 }), x, y, amp: item[4], period: item[5] });
  }
  sim.balls = balls.map((info) => ({
    info,
    lowest: 0,
    stuck: 0,
    warped: false,
    pendingWarp: false,
    skillAt: -Infinity,
    body: Bodies.circle(info.x, info.y + Math.random() * 10, BALL_R, { restitution: 0.65, friction: 0, frictionAir: 0.005, density: 0.004 }),
  }));

  // 범퍼에 닿으면 범퍼 가운데에서 바깥쪽으로 튕김, 역전 구멍에 닿으면 다음 단계 뒤 핀 숲 위로
  const ballOf = new Map(sim.balls.map((b) => [b.body.id, b]));
  const bumperOf = new Map(sim.bumpers.map((b) => [b.body.id, b]));
  const warpIds = new Set(sim.warps.map((w) => w.id));
  Events.on(engine, "collisionStart", (e) => {
    for (const { bodyA, bodyB } of e.pairs) {
      const ball = ballOf.get(bodyA.id) ?? ballOf.get(bodyB.id);
      if (!ball) continue;
      const other = ball.body === bodyA ? bodyB : bodyA;
      const bumper = bumperOf.get(other.id);
      if (bumper) {
        const dx = ball.body.position.x - other.position.x;
        const dy = ball.body.position.y - other.position.y;
        const d = Math.hypot(dx, dy) || 1;
        Body.setVelocity(ball.body, { x: (dx / d) * KICK, y: (dy / d) * KICK });
        bumper.hitAt = sim.time;
      } else if (warpIds.has(other.id) && !ball.warped) ball.pendingWarp = true;
    }
  });

  Composite.add(engine.world, [...statics, ...sim.spins.map((s) => s.body), ...sim.sliders.map((s) => s.body), ...sim.bumpers.map((b) => b.body), ...sim.warps, ...sim.balls.map((b) => b.body)]);
  return sim;
}

// elapsed(ms) 만큼 고정 간격으로 진행 — 도착한 공 정보를 순서대로 돌려줌
export function advance(sim: Sim, elapsed: number): StepResult {
  const result: StepResult = { arrived: [], warped: [] };
  sim.carry = Math.min(sim.carry + elapsed, STEP * 8);
  while (sim.carry >= STEP) {
    sim.carry -= STEP;
    for (const s of sim.spins) {
      Body.setAngle(s.body, s.body.angle + s.speed);
      Body.setPosition(s.body, { x: s.x, y: s.y });
    }
    const step = sim.time / STEP;
    for (const s of sim.sliders) Body.setPosition(s.body, { x: s.x + s.amp * Math.sin((step / s.period) * Math.PI * 2), y: s.y });
    Engine.update(sim.engine, STEP);
    sim.time += STEP;
    for (const ball of [...sim.balls]) {
      // 역전 구멍 — 핀 숲 위 아무 데로
      if (ball.pendingWarp) {
        ball.pendingWarp = false;
        ball.warped = true;
        Body.setPosition(ball.body, { x: W * 0.15 + Math.random() * W * 0.7, y: WARP_Y });
        Body.setVelocity(ball.body, { x: 0, y: 0 });
        ball.lowest = WARP_Y;
        ball.stuck = 0;
        result.warped.push(ball.info.name);
        continue;
      }
      const { x, y } = ball.body.position;
      if ((y >= GOAL_Y - BALL_R && x >= GATE_X - BALL_R * 2 && x <= GATE_X + GATE_W + BALL_R * 2) || y > H + 50) {
        Composite.remove(sim.engine.world, ball.body);
        sim.balls.splice(sim.balls.indexOf(ball), 1);
        result.arrived.push(ball.info);
        continue;
      }
      // 스킬 — 가끔 아무 방향으로 튀어 오름 (모든 공이 같은 확률, 출발 직후·깔때기 안은 빼고)
      if (sim.skills && y > 300 && y < FUNNEL_TOP && Math.random() < SKILL_CHANCE) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
        Body.setVelocity(ball.body, { x: Math.cos(angle) * SKILL_POWER, y: Math.sin(angle) * SKILL_POWER });
        ball.skillAt = sim.time;
      }
      // 어딘가에 걸려 5초 동안 더 내려가지 못하면 좌우 아무 쪽으로 툭 쳐 줌 (그래도 안 되면 옮김)
      // 가운데 쪽으로만 밀면 지그재그 비탈 끝에서 다시 위로 밀려 못 빠져나옴
      if (y > ball.lowest + 5) {
        ball.lowest = y;
        ball.stuck = 0;
      } else if (++ball.stuck % 300 === 0) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        if (ball.stuck >= 600) Body.setPosition(ball.body, { x: Math.min(W - BALL_R * 2, Math.max(BALL_R * 2, x + dir * BALL_R * 5)), y: y - BALL_R });
        Body.setVelocity(ball.body, { x: dir * 8, y: -3 });
      }
    }
    if (sim.time >= TIME_LIMIT) {
      result.arrived.push(...sim.balls.sort((a, b) => b.body.position.y - a.body.position.y).map((b) => b.info));
      sim.balls.forEach((b) => Composite.remove(sim.engine.world, b.body));
      sim.balls = [];
      break;
    }
  }
  return result;
}

export const disposeSim = (sim: Sim) => {
  Events.off(sim.engine, "collisionStart");
  Composite.clear(sim.engine.world, false);
  Engine.clear(sim.engine);
};

// 카메라가 따라갈 공 — 먼저 도착 모드는 가장 아래, 마지막 도착 모드는 가장 위
export function focusBall(sim: Sim, last: boolean) {
  if (!sim.balls.length) return null;
  const ball = sim.balls.reduce((a, b) => ((last ? b.body.position.y < a.body.position.y : b.body.position.y > a.body.position.y) ? b : a));
  return { name: ball.info.name, x: ball.body.position.x, y: ball.body.position.y };
}

// 승부가 갈리기 직전 — 먼저 도착: 아직 아무도 안 들어왔고 선두가 결승 앞 / 마지막 도착: 두 개 남았고 앞 공이 결승 앞
export function isClimax(sim: Sim, last: boolean, arrivedCount: number) {
  if (last ? sim.balls.length !== 2 : arrivedCount > 0) return false;
  return sim.balls.some((b) => b.body.position.y > CLIMAX_Y);
}

// 지금 순위 — 먼저 도착 모드는 아래 있는 공부터, 마지막 도착 모드는 위에 있는 공부터
export function standing(sim: Sim, last: boolean) {
  return [...sim.balls].sort((a, b) => (last ? a.body.position.y - b.body.position.y : b.body.position.y - a.body.position.y)).map((b) => b.info);
}

function fillBody(ctx: CanvasRenderingContext2D, body: Matter.Body) {
  ctx.beginPath();
  body.vertices.forEach((v, i) => (i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)));
  ctx.closePath();
  ctx.fill();
}

const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
};

// 판 한 장 그리기 (지금 변환 그대로) — detail 이면 구역 이름·공 이름까지
function drawWorld(ctx: CanvasRenderingContext2D, colors: Colors, world: Sim, balls: (BallInfo & { skillAt?: number })[], textOf: (color: string) => string, px: number, detail: boolean, focus?: string) {
  if (detail) {
    ctx.fillStyle = colors.label;
    ctx.font = "700 40px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (const [name, y] of ZONES) ctx.fillText(name, 24, y);
  }
  for (const body of world.statics) {
    ctx.fillStyle = body.circleRadius ? colors.wall : colors.bar;
    if (body.circleRadius) {
      circle(ctx, body.position.x, body.position.y, body.circleRadius);
      ctx.fill();
    } else fillBody(ctx, body);
  }
  ctx.fillStyle = colors.spin;
  world.spins.forEach((s) => fillBody(ctx, s.body));
  world.sliders.forEach((s) => fillBody(ctx, s.body));
  for (const b of world.bumpers) {
    // 맞은 직후 0.2초 동안 진하게
    ctx.fillStyle = world.time - b.hitAt < 200 ? colors.bumperHit : colors.bumper;
    circle(ctx, b.body.position.x, b.body.position.y, b.body.circleRadius ?? 0);
    ctx.fill();
  }
  for (const w of world.warps) {
    ctx.fillStyle = colors.hole;
    circle(ctx, w.position.x, w.position.y, w.circleRadius ?? 0);
    ctx.fill();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  // 출구 표시
  ctx.fillStyle = colors.accent;
  ctx.fillRect(GATE_X, H - 6, GATE_W, 6);

  const r = detail ? BALL_R : BALL_R * 2.2; // 미니맵에서는 공을 크게
  ctx.font = `600 ${Math.round(BALL_R * 0.9)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const b of balls) {
    // 스킬 쓴 공 — 0.5초 동안 퍼지는 고리
    const since = world.time - (b.skillAt ?? -Infinity);
    if (detail && since < 500) {
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 4;
      circle(ctx, b.x, b.y, BALL_R + since / 8);
      ctx.stroke();
    }
    ctx.fillStyle = b.color;
    circle(ctx, b.x, b.y, r);
    ctx.fill();
    if (!detail) continue;
    if (b.name === focus) {
      ctx.strokeStyle = colors.accent;
      ctx.lineWidth = 5;
      circle(ctx, b.x, b.y, BALL_R + 8);
      ctx.stroke();
    }
    // 공이 충분히 크면 첫 글자, 그 아래 이름
    if (BALL_R * px >= 6) {
      ctx.fillStyle = textOf(b.color);
      ctx.fillText([...b.name][0] ?? "", b.x, b.y + 1);
    }
    if (BALL_R * px >= 12) {
      ctx.fillStyle = colors.text;
      ctx.fillText(b.name, b.x, b.y + BALL_R + 18);
    }
  }
}

export interface Camera {
  x: number;
  y: number;
  zoom: number; // 판 폭 전체 = 1
}

// 메인 화면 + 오른쪽 위 미니맵(코스 전체와 지금 보이는 범위)
export function draw(ctx: CanvasRenderingContext2D, colors: Colors, cam: Camera, sim: Sim | null, preview: BallInfo[], textOf: (color: string) => string, focus?: string) {
  const { width, height } = ctx.canvas;
  const world = sim ?? previewWorld();
  const balls = sim ? sim.balls.map((b) => ({ ...b.info, x: b.body.position.x, y: b.body.position.y, skillAt: b.skillAt })) : preview;
  const scale = (width * cam.zoom) / W;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = colors.board;
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(scale, 0, 0, scale, -cam.x * scale, -cam.y * scale);
  drawWorld(ctx, colors, world, balls, textOf, scale, true, focus);

  // 미니맵 — 높이의 절반, 테두리 상자 안
  const m = (height * 0.5) / H;
  const pad = Math.round(8 * (width / 400));
  const ox = width - W * m - pad;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.92;
  ctx.fillStyle = colors.board;
  ctx.fillRect(ox, pad, W * m, H * m);
  ctx.globalAlpha = 1;
  ctx.setTransform(m, 0, 0, m, ox, pad);
  drawWorld(ctx, colors, world, balls, textOf, m, false);
  ctx.strokeStyle = colors.wall;
  ctx.lineWidth = 1 / m;
  ctx.strokeRect(0, 0, W, H);
  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 2 / m;
  ctx.strokeRect(cam.x, cam.y, W / cam.zoom, height / scale);
}

// 시작 전 판 그림용 (한 번만 만들어 둠)
let preview: Sim | null = null;
function previewWorld() {
  preview ??= createSim([], false);
  return preview;
}
