"use client";

import { type CSSProperties, type PointerEvent, useState } from "react";
import { shortKo } from "@/lib/ko-number";

// 확률(x) · 비용(y) 그래프 — 강화 기대값 계산기 공통: 하위 N% 안에 끝나려면 얼마가 드는지 선으로.
// 0~99% 까지(맨 끝 1% 는 너무 높아 선이 눌림), 하위 10·33·50·66·90% 점 + 평균 가로 점선. 마우스 = 그 확률의 값
const W = 640, H = 220, L = 52, R = 12, TOP = 12, AX = 22;
const MAX_P = 99;
const MARKS: [number, string][] = [[10, "10%"], [33, "33%"], [50, "50%"], [66, "66%"], [90, "90%"]];

/** 눈금 — 1·2·5 × 10ⁿ 간격으로 4~6개 */
function niceTicks(hi: number) {
  const raw = hi / 5;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * p).find((v) => v >= raw) ?? raw); // 횟수처럼 작은 값은 1 간격부터
  return Array.from({ length: Math.floor(hi / step) + 1 }, (_, i) => i * step);
}

/** quantiles — 하위 0~100% 1% 간격 값 101개(`lib/quantiles`), text — 값 표기(마우스 상자), title — 값의 전체 표기 */
export function QuantileCurve({ quantiles: q, mean, text, title, label }: { quantiles: number[]; mean: number; text: (v: number) => string; title?: (v: number) => string; label: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [tip, setTip] = useState<CSSProperties>();
  const hi = Math.max(q[MAX_P], 1);
  const baseY = H - AX;
  const x = (p: number) => L + (p / 100) * (W - L - R);
  const y = (v: number) => baseY - (Math.min(v, hi) / hi) * (baseY - TOP);
  const line = q.slice(0, MAX_P + 1).map((v, p) => `${p ? "L" : "M"}${x(p).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const flip = px > r.width - 180;
    setTip({ left: px + (flip ? -12 : 12), top: e.clientY - r.top + 12, transform: flip ? "translateX(-100%)" : undefined });
    const p = Math.round((((px / r.width) * W - L) / (W - L - R)) * 100);
    setHover(Math.min(MAX_P, Math.max(0, p)));
  };
  return (
    <div className="relative" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
        {niceTicks(hi).map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
            <text x={L - 6} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-2xs">{v ? shortKo(v) : "0"}</text>
          </g>
        ))}
        {[0, 25, 50, 75, 100].map((p) => (
          <text key={p} x={x(p)} y={H - 6} textAnchor={p === 0 ? "start" : p === 100 ? "end" : "middle"} className="fill-muted-foreground text-2xs">{p}%</text>
        ))}
        <line x1={L} x2={W - R} y1={baseY} y2={baseY} className="stroke-muted-foreground" strokeWidth={1} />
        {mean <= hi && <line x1={L} x2={W - R} y1={y(mean)} y2={y(mean)} className="stroke-primary" strokeWidth={1.5} strokeDasharray="4 3" />}
        <path d={line} className="fill-none stroke-primary" strokeWidth={2} strokeLinejoin="round" />
        {MARKS.map(([p, mark]) => (
          <g key={p}>
            <circle cx={x(p)} cy={y(q[p])} r={4} className="fill-primary stroke-background" strokeWidth={2} />
            <text x={x(p)} y={y(q[p]) - 8} textAnchor="middle" className="fill-foreground text-2xs">{mark}</text>
          </g>
        ))}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={TOP} y2={baseY} className="stroke-foreground" strokeWidth={1} />}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute z-10 flex flex-col gap-tight rounded-md border bg-background p-inline text-xs whitespace-nowrap" style={tip}>
          <span className="text-muted-foreground">하위 {hover}%</span>
          <b className="font-mono tabular-nums" title={title?.(q[hover])}>{text(q[hover])}</b>
        </div>
      )}
    </div>
  );
}
