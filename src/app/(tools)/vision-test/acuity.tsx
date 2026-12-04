"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { InfoList } from "@/components/kit/info-list";
import { Segmented } from "@/components/kit/segmented";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { localValue } from "@/lib/local-value";
import { randomIndex } from "@/lib/random";

// 시력표 글자(E) — 시력 1.0 이면 글자 전체가 5분(1/12도). 한 단계 3번 중 2번 맞히면 다음 단계
const LEVELS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.2, 1.5];
const TRIES = 3;
const CARD_MM = 85.6; // 신용카드 가로
const cardStore = localValue("vision-test:card-px", 324, (v) => (typeof v === "number" && v >= 150 && v <= 900 ? v : undefined));
const DISTANCES = [{ value: "1", label: "1m" }, { value: "2", label: "2m" }, { value: "3", label: "3m" }] as const;
type Direction = 0 | 1 | 2 | 3; // E 가 열린 쪽 — 오른쪽·아래·왼쪽·위
const DIRECTIONS: { d: Direction; label: string; key: string }[] = [
  { d: 3, label: "↑", key: "ArrowUp" }, { d: 0, label: "→", key: "ArrowRight" }, { d: 1, label: "↓", key: "ArrowDown" }, { d: 2, label: "←", key: "ArrowLeft" },
];
type Eye = "right" | "left";
const EYES = [{ value: "right", label: "오른쪽 눈" }, { value: "left", label: "왼쪽 눈" }] as const;
interface Run { level: number; tries: number; correct: number; direction: Direction; passed: number | null }

const letterMm = (distanceM: number, acuity: number) => distanceM * 1000 * Math.tan(((5 / 60 / acuity) * Math.PI) / 180);
const random = () => randomIndex(4) as Direction;

/** 5×5 칸 E — 열린 쪽이 오른쪽 */
function LetterE({ size, direction }: { size: number; direction: Direction }) {
  return (
    <svg width={size} height={size} viewBox="0 0 5 5" style={{ transform: `rotate(${direction * 90}deg)` }} aria-hidden>
      <path d="M0 0h5v1H1v1h4v1H1v1h4v1H0z" fill="currentColor" />
    </svg>
  );
}

export function Acuity() {
  const cardPx = cardStore.use();
  const [distance, setDistance] = useState<"1" | "2" | "3">("2");
  const [eye, setEye] = useState<Eye>("right");
  const [run, setRun] = useState<Run | null>(null);
  const [results, setResults] = useState<Partial<Record<Eye, number | null>>>({});

  const finish = (passed: number | null) => {
    setResults((r) => ({ ...r, [eye]: passed }));
    setRun(null);
  };
  function answer(d: Direction) {
    if (!run) return;
    const correct = run.correct + (d === run.direction ? 1 : 0);
    const tries = run.tries + 1;
    if (correct >= 2 && run.level === LEVELS.length - 1) return finish(LEVELS[run.level]);
    if (correct >= 2) return setRun({ level: run.level + 1, tries: 0, correct: 0, direction: random(), passed: LEVELS[run.level] });
    if (tries - correct >= 2 || tries >= TRIES) return finish(run.passed);
    setRun({ ...run, tries, correct, direction: random() });
  }
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    const hit = DIRECTIONS.find((x) => x.key === e.key);
    if (!run || !hit) return;
    e.preventDefault();
    answer(hit.d);
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const size = run ? Math.max(1, Math.round(letterMm(Number(distance), LEVELS[run.level]) * (cardPx / CARD_MM))) : 0;

  return (
    <Section title="시력 검사">
      {!run ? (
        <>
          <div className="flex flex-col gap-tight text-sm">
            <span className="font-medium">카드를 화면에 대고 상자 가로를 맞춰요</span>
            <div className="max-w-full rounded-md border-2 border-primary-text bg-primary-soft" style={{ width: cardPx, height: cardPx * (53.98 / CARD_MM) }} />
            <Range min={150} max={900} value={cardPx} aria-label="카드 크기" onChange={(e) => cardStore.set(Number(e.target.value))} />
          </div>
          <div className="flex flex-wrap items-center gap-inline">
            <Segmented label="화면과 거리" options={DISTANCES} value={distance} onChange={setDistance} />
            <Segmented label="눈" options={EYES} value={eye} onChange={setEye} />
            <Button size="sm" onClick={() => setRun({ level: 0, tries: 0, correct: 0, direction: random(), passed: null })}>검사 시작</Button>
          </div>
          <p className="text-xs text-muted-foreground">화면에서 {distance}m 떨어져 다른 눈을 가리고 재요</p>
          {Object.keys(results).length > 0 && <InfoList items={EYES.filter((e) => e.value in results).map((e) => [e.label, results[e.value] == null ? "0.1 미만" : results[e.value]!.toFixed(1)] as const)} />}
        </>
      ) : (
        <>
          <span className="text-xs text-muted-foreground">{EYES.find((e) => e.value === eye)!.label} · 시력 {LEVELS[run.level].toFixed(1)} 단계 · 방향키도 돼요</span>
          <div className="flex h-64 items-center justify-center rounded-md border bg-white text-black"><LetterE size={size} direction={run.direction} /></div>
          <div className="flex flex-wrap items-center gap-inline">
            {DIRECTIONS.map(({ d, label }) => <Button key={d} variant="outline" className="w-12 font-mono" onClick={() => answer(d)}>{label}</Button>)}
            <Button size="sm" variant="ghost" onClick={() => finish(run.passed)}>그만</Button>
          </div>
        </>
      )}
    </Section>
  );
}
