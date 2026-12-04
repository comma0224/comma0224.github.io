"use client";

import { useState } from "react";
import { ESFERA, ESFERA_SOURCE, MAP, RECIPES, TICKS, tickIndex } from "./data";
import { Columns } from "@/components/kit/columns";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";


// 에스페라 각도 게이지 — 왼쪽 아래 포탑에서 위(1-1)부터 오른쪽 수평(6-4)까지 사분원
const PIVOT = { x: 24, y: 216 };
const R = 180;
const pointAt = (i: number, r: number) => {
  const a = (i / TICKS) * (Math.PI / 2);
  // 소수 둘째 자리까지 — 서버·브라우저의 sin·cos 끝자리가 달라 hydration 이 어긋나지 않게
  const round = (v: number) => Math.round(v * 100) / 100;
  return { x: round(PIVOT.x + r * Math.sin(a)), y: round(PIVOT.y - r * Math.cos(a)) };
};

function Gauge({ shots }: { shots: [string, number][] }) {
  const end = pointAt(TICKS, R);
  return (
    <svg viewBox="0 0 240 240" className="w-full max-w-80" role="img" aria-label="포탑 각도 눈금과 쏠 위치">
      <path d={`M ${PIVOT.x} ${PIVOT.y - R} A ${R} ${R} 0 0 1 ${end.x} ${end.y}`} className="fill-none stroke-line-strong" strokeWidth={2} />
      {Array.from({ length: TICKS + 1 }, (_, i) => {
        const section = i % 3 === 0 && i < TICKS;
        const a = pointAt(i, R - (section ? 14 : 7));
        const b = pointAt(i, R);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-line-strong" strokeWidth={section ? 2 : 1} />;
      })}
      {[1, 2, 3, 4, 5, 6].map((n) => {
        const p = pointAt((n - 1) * 3 + 1, R - 26);
        return (
          <text key={n} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground text-2xs">
            {n}
          </text>
        );
      })}
      {shots.map(([mark], order) => {
        const i = tickIndex(mark);
        const a = pointAt(i, R - 4);
        const b = pointAt(i, R + 14);
        const label = pointAt(i, R + 26);
        return (
          <g key={`${mark}-${order}`}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="stroke-primary" strokeWidth={2} />
            <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" className="fill-primary-text text-2xs font-semibold">
              {order + 1}
            </text>
          </g>
        );
      })}
      <circle cx={PIVOT.x} cy={PIVOT.y} r={5} className="fill-muted-foreground" />
    </svg>
  );
}


export function WeeklyTool() {
  const [recipe, setRecipe] = useState(0);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"A" | "B">("A");

  const q = query.trim();
  const matches = RECIPES.map((r, i) => ({ r, i })).filter(({ r }) => !q || r.names.some((n) => n.includes(q)));
  const picked = RECIPES[q && matches.length ? matches[0].i : recipe];
  const need = new Map(picked.items);
  const esfera = ESFERA.find((e) => e.type === type)!;

  return (
      <Columns>
        <Section title="배고픈 무토">
          <Input aria-label="요리 이름 찾기" placeholder="요리 이름" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full @md:w-48" />
          <div className="flex flex-wrap items-center gap-inline">
            {matches.map(({ r, i }) => (
              <Button
                key={r.names[0]}
                size="sm"
                variant="outline"
                aria-pressed={picked === r}
                className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
                onClick={() => {
                  setRecipe(i);
                  setQuery("");
                }}
              >
                {r.names.join(" · ")}
              </Button>
            ))}
            {!matches.length && <p className="text-sm text-muted-foreground">못 찾았어요..</p>}
          </div>

          <div className="flex flex-col gap-inline">
            <h3 className="text-sm font-medium">{picked.names.join(" · ")}</h3>
            <p className="text-sm">
              {picked.items.map(([item, n], i) => (
                <span key={item}>
                  {i > 0 && " + "}
                  {item} <span className="font-mono tabular-nums">{n}</span>개
                </span>
              ))}
            </p>
          </div>

          <div className="flex flex-col gap-tight">
            <div className="grid grid-cols-5 gap-tight">
              {MAP.map((m) => (
                <span
                  key={m.item}
                  className={cn(
                    "flex min-h-11 flex-col items-center justify-center rounded-md border text-xs break-keep",
                    m.row === "top" ? "row-start-1" : "row-start-3",
                    ["col-start-1", "col-start-2", "col-start-3", "col-start-4", "col-start-5"][m.col - 1],
                    need.has(m.item) ? "border-primary bg-primary-soft font-semibold" : "text-muted-foreground",
                  )}
                >
                  {m.item}
                  {need.has(m.item) && <span className="font-mono tabular-nums">{need.get(m.item)}</span>}
                </span>
              ))}
              <span className="col-span-5 row-start-2 text-center text-xs text-muted-foreground">↑ 위층 · 아래층 ↓</span>
              <span className="col-span-5 col-start-1 row-start-4 text-center text-xs text-muted-foreground">시작 (아래 가운데) · 강 아래로 내려가면 양 끝으로 이동</span>
            </div>
          </div>
        </Section>

        <Section title="프로텍트 에스페라">
          <Segmented label="유형" options={ESFERA.map((e) => ({ value: e.type, label: `${e.type}유형` }))} value={type} onChange={setType} />
          <p className="text-sm break-keep">{esfera.how}</p>
          <div className="flex flex-wrap items-start gap-group">
            <Gauge shots={esfera.shots} />
            <ol className="flex flex-col gap-tight text-sm">
              {esfera.shots.map(([mark, n], i) => (
                <li key={`${mark}-${i}`} className="flex items-center gap-inline">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-muted-foreground">{i + 1}</span>
                  <span className="font-mono tabular-nums">{mark}</span>
                  <span className="text-muted-foreground">{n}발</span>
                </li>
              ))}
            </ol>
          </div>
          <p className="text-xs text-muted-foreground break-keep">
            총 10발 · 순서 출처:{" "}
            <a href={ESFERA_SOURCE} target="_blank" rel="noreferrer" className="underline hover:text-foreground">
              메이플스토리 인벤 &apos;프로텍트 에스페라 첫10발컷 상세공략&apos;
            </a>
          </p>
        </Section>
      </Columns>

    
  );
}
