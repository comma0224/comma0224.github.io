"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { randomIndex } from "@/lib/random";
import { cn } from "@/lib/utils";

type Mode = "dice" | "coin";
interface Roll { mode: Mode; sides: number; values: number[] } // 주사위 눈 / 동전 0 = 앞, 1 = 뒤

const MODES = [{ value: "dice", label: "주사위" }, { value: "coin", label: "동전" }] as const;
const COUNTS = Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}개` }));
const SIDES = [4, 6, 8, 10, 12, 20].map((s) => ({ value: String(s), label: `${s}면` }));
const ROLL_MS = 500;
// 6면 주사위 눈 위치 (3×3 칸 번호)
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function Die({ value, sides, rolling }: { value: number; sides: number; rolling: boolean }) {
  return (
    <div className={cn("flex size-16 items-center justify-center rounded-md border bg-paper text-neutral-900", rolling && "animate-pulse")}>
      {sides === 6 ? (
        <div className="grid size-11 grid-cols-3 grid-rows-3">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i} className="flex items-center justify-center">
              {PIPS[value].includes(i) && <span className={cn("size-2.5 rounded-full", value === 1 ? "bg-danger" : "bg-neutral-900")} />}
            </span>
          ))}
        </div>
      ) : (
        <span className="font-mono text-2xl font-bold tabular-nums">{value}</span>
      )}
    </div>
  );
}

const Coin = ({ value, rolling }: { value: number; rolling: boolean }) => (
  <div className={cn("flex size-16 items-center justify-center rounded-full border-2 text-base font-bold", value === 0 ? "border-warning-border bg-warning-soft text-warning" : "bg-muted text-muted-foreground", rolling && "animate-pulse")}>
    {value === 0 ? "앞" : "뒤"}
  </div>
);

const summary = (r: Roll) =>
  r.mode === "dice" ? `합계 ${r.values.reduce((a, b) => a + b, 0)}` : `앞 ${r.values.filter((v) => v === 0).length} · 뒤 ${r.values.filter((v) => v === 1).length}`;

export function DiceTool() {
  const [mode, setMode] = useState<Mode>("dice");
  const [count, setCount] = useState(2);
  const [sides, setSides] = useState(6);
  const [roll, setRoll] = useState<Roll | null>(null);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<Roll[]>([]);

  const make = (): Roll => ({ mode, sides, values: Array.from({ length: count }, () => (mode === "dice" ? randomIndex(sides) + 1 : randomIndex(2))) });
  function toss() {
    if (rolling) return;
    setRolling(true);
    setRoll(make());
  }

  // 굴리는 동안 눈을 몇 번 바꿔 보여 주고 마지막 값을 확정
  const settle = useEffectEvent(() => {
    const final = make();
    setRoll(final);
    setHistory((h) => [final, ...h].slice(0, 10));
    setRolling(false);
  });
  useEffect(() => {
    if (!rolling) return;
    const flicker = setInterval(() => setRoll((r) => (r ? { ...r, values: r.values.map(() => (r.mode === "dice" ? randomIndex(r.sides) + 1 : randomIndex(2))) } : r)), 80);
    const done = setTimeout(() => {
      clearInterval(flicker);
      settle();
    }, ROLL_MS);
    return () => {
      clearInterval(flicker);
      clearTimeout(done);
    };
  }, [rolling]);

  // Space 로 던지기
  const onSpace = useEffectEvent(toss);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || (e.target as HTMLElement).closest("input, textarea, select, button")) return;
      e.preventDefault();
      onSpace();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Section title="던지기" action={<Segmented label="종류" options={MODES} value={mode} onChange={(m) => { setMode(m); setRoll(null); }} />}>
      <div className="flex flex-wrap items-center gap-inline text-sm">
        <Pick aria-label="개수" options={COUNTS} value={String(count)} onChange={(v) => setCount(Number(v))} className="w-24" />
        {mode === "dice" && <Pick aria-label="면 수" options={SIDES} value={String(sides)} onChange={(v) => { setSides(Number(v)); setRoll(null); }} className="w-24" />}
        <Button size="sm" disabled={rolling} onClick={toss}>던지기</Button>
      </div>

      {roll && (
        <div className="flex flex-col items-center gap-group py-group">
          <div className="flex flex-wrap justify-center gap-group">
            {roll.values.map((v, i) => (roll.mode === "dice" ? <Die key={i} value={v} sides={roll.sides} rolling={rolling} /> : <Coin key={i} value={v} rolling={rolling} />))}
          </div>
          <p className={cn("font-mono text-xl font-semibold tabular-nums", rolling && "invisible")}>{summary(roll)}</p>
        </div>
      )}

      {history.length > 0 && (
        <div className="flex flex-col gap-inline">
          <h3 className="text-sm font-medium">최근 결과</h3>
          <ol className="flex flex-col gap-tight text-sm">
            {history.map((h, i) => (
              <li key={i} className="flex flex-wrap gap-x-group">
                <span className="font-mono tabular-nums">{h.mode === "dice" ? h.values.join(", ") : h.values.map((v) => (v ? "뒤" : "앞")).join(" ")}</span>
                <span className="text-muted-foreground">{h.mode === "dice" ? `${h.sides}면 · ${summary(h)}` : summary(h)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}
