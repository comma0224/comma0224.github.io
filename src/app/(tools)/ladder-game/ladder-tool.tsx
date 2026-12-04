"use client";

import { Minus, Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { randomIndex, shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";

const MIN = 2;
const MAX = 10;
const ROWS = 10;
// SVG 높이(px) — 너비는 화면에 맞춰 재고 세로줄 간격 = 너비 / 인원
const HEIGHT = 288;
const rowY = (r: number) => ((r + 1) * HEIGHT) / (ROWS + 1);
const PATH_CLASS = ["stroke-primary", "stroke-info", "stroke-chart-3", "stroke-warning", "stroke-danger"];

// rungs[row][i]: i 번째와 i+1 번째 세로줄 사이 가로줄. 옆 칸과 붙지 않게, 칸마다 최소 하나
// 가로줄 10단은 내려가며 한 칸씩만 옮겨 출발 자리 근처에 닿기 쉽다(10명이면 1번이 1번 결과 28%) —
// 결과를 아래 칸에 무작위로 놓아(slots — 공개 전엔 '?') 누구나 각 결과를 1/n 로 받게 한다
type Ladder = { rungs: boolean[][]; slots: number[] };
function makeLadder(n: number): Ladder {
  const rungs = Array.from({ length: ROWS }, () => Array<boolean>(n - 1).fill(false));
  for (const row of rungs) for (let i = 0; i < n - 1; i++) row[i] = !row[i - 1] && randomIndex(100) < 45;
  for (let i = 0; i < n - 1; i++) {
    if (rungs.some((row) => row[i])) continue;
    const free = rungs.map((row, r) => (!row[i - 1] && !row[i + 1] ? r : -1)).filter((r) => r >= 0);
    if (free.length) rungs[free[randomIndex(free.length)]][i] = true;
  }
  return { rungs, slots: shuffle(Array.from({ length: n }, (_, i) => i)) };
}

function trace(rungs: boolean[][], start: number, colWidth: number) {
  const x = (c: number) => (c + 0.5) * colWidth;
  let col = start;
  const points: [number, number][] = [[x(col), 0]];
  rungs.forEach((row, r) => {
    const next = row[col] ? col + 1 : row[col - 1] ? col - 1 : col;
    if (next !== col) {
      points.push([x(col), rowY(r)], [x(next), rowY(r)]);
      col = next;
    }
  });
  points.push([x(col), HEIGHT]);
  return { points: points.map((p) => p.join(",")).join(" "), end: col };
}

// 경로를 위에서 아래로 그리는 애니메이션 (움직임 줄이기 설정이면 바로)
function drawIn(el: SVGPolylineElement | null) {
  if (!el || el.dataset.drawn) return;
  el.dataset.drawn = "1";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: reduce ? 0 : 1200, easing: "linear", fill: "forwards" });
}

const defaultNames = (n: number) => Array.from({ length: n }, (_, i) => `참가자${i + 1}`);
const defaultResults = (n: number): string[] => Array.from({ length: n }, (_, i) => (i === 0 ? "당첨" : "꽝"));
const resize = (list: string[], n: number, fill: (n: number) => string[]) => [...list.slice(0, n), ...fill(n).slice(list.length)].slice(0, n);

export function LadderTool() {
  const [count, setCount] = useState(4);
  const [names, setNames] = useState(() => defaultNames(4));
  const [results, setResults] = useState(() => defaultResults(4));
  // 난수는 브라우저에서만 — 처음 그릴 때(정적 HTML)는 비어 있고 누를 때 만든다
  const [ladder, setLadder] = useState<Ladder | null>(null);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [version, setVersion] = useState(0); // 새 사다리마다 — 경로 애니메이션을 다시 그리게
  const [width, setWidth] = useState(0);

  const measure = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const remake = (n: number) => {
    setLadder(makeLadder(n));
    setRevealed([]);
    setVersion((v) => v + 1);
  };
  const changeCount = (n: number) => {
    const next = Math.max(MIN, Math.min(MAX, n));
    setCount(next);
    setNames((list) => resize(list, next, defaultNames));
    setResults((list) => resize(list, next, defaultResults));
    remake(next);
  };

  const current = ladder?.rungs[0]?.length === count - 1 ? ladder : null;
  const name = (i: number) => names[i]?.trim() || `참가자${i + 1}`;
  const result = (end: number) => {
    const i = current?.slots[end] ?? end;
    return results[i]?.trim() || `결과${i + 1}`;
  };
  const colWidth = width / count;
  const paths = current ? names.map((_, i) => trace(current.rungs, i, colWidth)) : [];
  const endOwner = new Map(revealed.map((i) => [paths[i]?.end, i]));
  const reveal = (i: number) => {
    if (!current) {
      const next = makeLadder(count);
      setLadder(next);
      setVersion((v) => v + 1);
    }
    setRevealed((r) => (r.includes(i) ? r : [...r, i]));
  };

  const editRow = (label: string, list: string[], set: (v: string[]) => void) => (
    <>
      <span className="self-center text-xs whitespace-nowrap text-muted-foreground">{label}</span>
      {list.map((v, i) => (
        <Input key={i} aria-label={`${label} ${i + 1}`} className="h-8 min-w-0 text-center" maxLength={10} value={v} onChange={(e) => set(list.map((x, j) => (j === i ? e.target.value : x)))} />
      ))}
    </>
  );

  return (
    <>
      <Section
        title="설정"
        action={
          <div className="flex items-center gap-tight">
            <Button size="icon-sm" variant="outline" title="인원 줄이기" aria-label="인원 줄이기" disabled={count <= MIN} onClick={() => changeCount(count - 1)}><Minus /></Button>
            <span className="w-12 text-center text-sm tabular-nums">{count}명</span>
            <Button size="icon-sm" variant="outline" title="인원 늘리기" aria-label="인원 늘리기" disabled={count >= MAX} onClick={() => changeCount(count + 1)}><Plus /></Button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <div className="grid gap-inline text-sm" style={{ gridTemplateColumns: `auto repeat(${count}, minmax(4.5rem, 1fr))` }}>
            {editRow("참가자", names, setNames)}
            {editRow("결과", results, setResults)}
          </div>
        </div>
      </Section>

      <Section
        title="사다리"
        action={
          <div className="flex items-center gap-inline">
            <Button size="sm" variant="outline" disabled={revealed.length === count} onClick={() => names.forEach((_, i) => reveal(i))}>모두 보기</Button>
            <Button size="sm" onClick={() => remake(count)}>다시 섞기</Button>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <div className="flex flex-col gap-inline" style={{ minWidth: count * 72 }}>
            {/* 칸 사이 간격 없이 같은 너비로 나눠 세로줄 위치(칸 가운데)와 맞춤 */}
            <div className="grid" style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}>
              {names.map((_, i) => (
                <div key={i} className="flex min-w-0 px-tight">
                  <Button size="sm" variant="outline" className="min-w-0 flex-1 truncate aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" aria-pressed={revealed.includes(i)} onClick={() => reveal(i)}>
                    {name(i)}
                  </Button>
                </div>
              ))}
            </div>
            <div ref={measure}>
              <svg width="100%" height={HEIGHT} className="block" role="img" aria-label="사다리">
                {names.map((_, i) => (
                  <line key={i} x1={(i + 0.5) * colWidth} y1={0} x2={(i + 0.5) * colWidth} y2={HEIGHT} className="stroke-muted-foreground" strokeWidth={2} />
                ))}
                {current?.rungs.map((row, r) =>
                  row.map((on, i) => (on ? <line key={`${r}-${i}`} x1={(i + 0.5) * colWidth} y1={rowY(r)} x2={(i + 1.5) * colWidth} y2={rowY(r)} className="stroke-muted-foreground" strokeWidth={2} /> : null)),
                )}
                {revealed.map((i, n) => paths[i] && (
                  <polyline
                    key={`${version}-${i}`}
                    ref={drawIn}
                    points={paths[i].points}
                    pathLength={1}
                    strokeDasharray="1 1"
                    strokeDashoffset={1}
                    fill="none"
                    strokeWidth={4}
                    strokeLinejoin="round"
                    className={PATH_CLASS[n % PATH_CLASS.length]}
                  />
                ))}
              </svg>
            </div>
            <div className="grid" style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}>
              {results.map((_, end) => {
                const owner = endOwner.get(end);
                return (
                  <div
                    key={end}
                    className={cn(
                      "mx-tight flex h-7 min-w-0 items-center justify-center truncate rounded-md border px-inline text-xs",
                      owner === undefined ? "border-dashed text-muted-foreground" : "bg-muted font-semibold",
                    )}
                    title={owner === undefined ? undefined : `${name(owner)} → ${result(end)}`}
                  >
                    {owner === undefined ? "?" : result(end)}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Section>

      {revealed.length > 0 && current && (
        <Section title="결과">
          <ul className="grid gap-inline @md:grid-cols-2 @5xl:grid-cols-3">
            {revealed.map((i) => (
              <li key={i} className="flex items-center gap-inline rounded-md border px-inline py-tight text-sm">
                <span className="truncate">{name(i)}</span>
                <span className="text-muted-foreground">→</span>
                <span className="truncate font-semibold">{result(paths[i].end)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}
