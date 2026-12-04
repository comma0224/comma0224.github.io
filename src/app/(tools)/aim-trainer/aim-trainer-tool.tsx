"use client";

import { InfoList } from "@/components/kit/info-list";
import { localValue } from "@/lib/local-value";
import { useEffect, useRef, useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";


const TARGETS = 30;
const RADIUS = 20; // px
const bestStore = localValue<number | null>("aim-trainer:best", null, (v) => (typeof v === "number" ? v : undefined));

type Phase = "idle" | "playing" | "done";

interface Stats {
  hits: number;
  misses: number;
  times: number[];
}

const EMPTY: Stats = { hits: 0, misses: 0, times: [] };
const average = (list: number[]) => (list.length ? Math.round(list.reduce((s, t) => s + t, 0) / list.length) : 0);


export function AimTrainerTool() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [target, setTarget] = useState({ x: 0.5, y: 0.5 });
  const [stats, setStats] = useState<Stats>(EMPTY);
  const best = bestStore.use();
  const shownAt = useRef(0);
  const arena = useRef<HTMLDivElement>(null);

  // 최고 기록 읽기, 다른 화면에 갔다 오면 하던 판은 처음부터
  useEffect(() => {
    const id = setTimeout(() => {
      setPhase((p) => (p === "playing" ? "idle" : p));
    });
    return () => clearTimeout(id);
  }, []);

  // 판 가장자리에 걸치지 않는 무작위 자리 (0~1 비율)
  function moveTarget() {
    const el = arena.current;
    const w = el?.clientWidth ?? 300;
    const h = el?.clientHeight ?? 300;
    setTarget({ x: (RADIUS + Math.random() * (w - RADIUS * 2)) / w, y: (RADIUS + Math.random() * (h - RADIUS * 2)) / h });
    shownAt.current = performance.now();
  }

  function start() {
    setStats(EMPTY);
    setPhase("playing");
    moveTarget();
  }

  function hit() {
    const times = [...stats.times, performance.now() - shownAt.current];
    const next = { ...stats, hits: stats.hits + 1, times };
    setStats(next);
    if (next.hits < TARGETS) return moveTarget();
    setPhase("done");
    const avg = average(times);
    if (best === null || avg < best) {
      bestStore.set(avg);
    }
  }

  const avg = average(stats.times);
  const shots = stats.hits + stats.misses;

  return (
      <Section title="게임" action={phase === "playing" && <Button size="sm" variant="outline" onClick={start}>다시 하기</Button>}>
        <div className="flex items-baseline justify-between text-sm">
          <span>맞힘 <span className="font-mono font-semibold tabular-nums">{stats.hits}/{TARGETS}</span></span>
          <span>빗나감 <span className="font-mono font-semibold tabular-nums">{stats.misses}</span></span>
          <span>평균 <span className="font-mono font-semibold tabular-nums">{avg}ms</span></span>
        </div>
        <div
          ref={arena}
          className="relative h-80 w-full touch-manipulation overflow-hidden rounded-md border select-none @md:h-96"
          onPointerDown={(e) => {
            if (phase === "playing" && e.target === e.currentTarget) setStats({ ...stats, misses: stats.misses + 1 });
          }}
        >
          {phase === "playing" && (
            <button
              type="button"
              aria-label="과녁"
              onPointerDown={(e) => {
                e.preventDefault();
                hit();
              }}
              className="absolute flex cursor-crosshair items-center justify-center rounded-full border-4 border-danger bg-white"
              style={{ width: RADIUS * 2, height: RADIUS * 2, left: `calc(${target.x * 100}% - ${RADIUS}px)`, top: `calc(${target.y * 100}% - ${RADIUS}px)` }}
            >
              <span className="h-2 w-2 rounded-full bg-danger" />
            </button>
          )}
          {phase !== "playing" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-inline text-center">
              {phase === "done" && (
                <>
                  <span className="font-mono text-3xl font-bold tabular-nums">{avg}ms</span>
                  <span className="text-sm">정확도 {shots ? Math.round((stats.hits / shots) * 100) : 0}%{best === avg ? " · 최고 기록이에요!" : ""}</span>
                </>
              )}
              <Button size="sm" onClick={start}>{phase === "done" ? "다시 하기" : "시작"}</Button>
            </div>
          )}
        </div>
        <InfoList
          items={[
            ["정확도", shots ? `${Math.round((stats.hits / shots) * 100)}%` : "-"],
            ["가장 빠른 과녁", stats.times.length ? `${Math.round(Math.min(...stats.times))}ms` : "-"],
            ["최고 기록 (평균)", best === null ? "-" : `${best}ms`],
          ]}
        />
      </Section>
    
  );
}
