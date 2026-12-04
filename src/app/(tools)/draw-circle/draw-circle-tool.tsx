"use client";

import { useRef, useState } from "react";
import { localValue } from "@/lib/local-value";
import { Notice } from "@/components/kit/notice";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";


const bestStore = localValue("draw-circle:best", 0, (v) => (typeof v === "number" ? v : undefined));
const MIN_RADIUS = 40;

type Point = [number, number];
type Result = { score: number; cx: number; cy: number; r: number } | { error: string };

// 점마다 그린 길이 몫 — 천천히 그린 곳(점이 촘촘함)이 점수를 더 차지하지 않게
function arcWeights(points: Point[]) {
  const seg = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  return points.map((_, i) => ((seg[i - 1] ?? 0) + (seg[i] ?? 0)) / 2);
}

// 원 맞추기(Kåsa 최소제곱) — x²+y² + ax + by + c = 0. 점의 평균을 중심으로 쓰면
// 한쪽을 천천히 그렸을 때 중심이 그쪽으로 쏠려 완벽한 원도 37점이 됐다
function fitCircle(points: Point[], w: number[]) {
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const v = [0, 0, 0];
  points.forEach(([x, y], i) => {
    const row = [x, y, 1];
    const z = -(x * x + y * y);
    for (let j = 0; j < 3; j++) {
      v[j] += w[i] * row[j] * z;
      for (let k = 0; k < 3; k++) m[j][k] += w[i] * row[j] * row[k];
    }
  });
  const [a, b, c] = solve(m, v);
  const cx = -a / 2;
  const cy = -b / 2;
  return { cx, cy, r: Math.sqrt(Math.max(0, cx * cx + cy * cy - c)) };
}

// 3×3 연립방정식 (크라메르)
function solve(m: number[][], v: number[]) {
  const det = (a: number[][]) =>
    a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
  const d = det(m) || 1e-9;
  return [0, 1, 2].map((col) => det(m.map((row, i) => row.map((x, j) => (j === col ? v[i] : x)))) / d);
}

// 그린 점들의 원 점수 — 맞춘 원에서 거리가 얼마나 고른지. 한 바퀴를 다 돌아야 함
function evaluate(points: Point[]): Result {
  if (points.length < 10) return { error: "조금 더 길게 그려 주세요.." };
  const w = arcWeights(points);
  const total = w.reduce((s, x) => s + x, 0) || 1;
  const { cx, cy, r } = fitCircle(points, w);
  const radii = points.map(([x, y]) => Math.hypot(x - cx, y - cy));
  if (r < MIN_RADIUS) return { error: "원이 너무 작아요.. 더 크게 그려 주세요." };
  // 중심을 도는 각도의 합 — 한 바퀴(360°)에 가까워야 함
  let turned = 0;
  for (let i = 1; i < points.length; i++) {
    let d = Math.atan2(points[i][1] - cy, points[i][0] - cx) - Math.atan2(points[i - 1][1] - cy, points[i - 1][0] - cx);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    turned += d;
  }
  const degrees = Math.abs((turned * 180) / Math.PI);
  if (degrees < 320) return { error: "한 바퀴를 끝까지 그려 주세요.." };
  if (degrees > 420) return { error: "한 바퀴만 그려 주세요.." };
  const error = radii.reduce((s, v, i) => s + w[i] * Math.abs(v - r), 0) / total / r;
  const gap = Math.hypot(points[0][0] - points.at(-1)![0], points[0][1] - points.at(-1)![1]) / r;
  const score = Math.max(0, Math.min(100, 100 - error * 300 - Math.max(0, gap - 0.1) * 20));
  return { score: Math.round(score * 10) / 10, cx, cy, r };
}

export function DrawCircleTool() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const points = useRef<Point[]>([]);
  const [drawing, setDrawing] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const best = bestStore.use();


  const colors = () => {
    const css = getComputedStyle(document.documentElement);
    return (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  };

  function prepare() {
    const el = canvas.current!;
    const rect = el.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    el.width = rect.width * dpr;
    el.height = rect.height * dpr;
    const ctx = el.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    // 가운데 점 — 어디를 중심으로 그릴지 표시
    ctx.fillStyle = colors()("muted-foreground");
    ctx.beginPath();
    ctx.arc(rect.width / 2, rect.height / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    return ctx;
  }

  const at = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    prepare();
    points.current = [at(e)];
    setDrawing(true);
    setResult(null);
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing) return;
    const p = at(e);
    const prev = points.current.at(-1)!;
    points.current.push(p);
    const ctx = canvas.current!.getContext("2d")!;
    ctx.strokeStyle = colors()("primary");
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  }

  function onUp() {
    if (!drawing) return;
    setDrawing(false);
    const r = evaluate(points.current);
    setResult(r);
    if (!("score" in r)) return;
    const ctx = canvas.current!.getContext("2d")!;
    ctx.strokeStyle = colors()("chart-3");
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(r.cx, r.cy, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (r.score > best) bestStore.set(r.score);
  }

  return (
      <Section title="그리기">
        <div className="mx-auto flex w-full max-w-[480px] flex-col gap-group">
          <StatTiles items={[["점수", result && "score" in result ? `${result.score.toFixed(1)}%` : "-"], ["최고", best ? `${best.toFixed(1)}%` : "-"]]} />
          <div className="relative">
            <canvas
              ref={canvas}
              role="img"
              aria-label="원 그리는 판"
              className="aspect-square w-full cursor-crosshair touch-none rounded-md border"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            />
            {!drawing && !result && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">여기에 원을 그려 주세요</span>
            )}
          </div>
          {result && ("error" in result ? <Notice variant="warning">{result.error}</Notice> : result.score >= 90 && <Notice variant="info">{result.score >= 97 ? "거의 완벽한 원이에요!" : "아주 동그래요!"}</Notice>)}
        </div>
      </Section>
    
  );
}
