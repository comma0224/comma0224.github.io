"use client";

import { InfoList } from "@/components/kit/info-list";
import { localValue } from "@/lib/local-value";
import { useEffect, useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";


const SIZE = 25;
const LAST = 50;
const bestStore = localValue<number | null>("one-to-fifty:best", null, (v) => (typeof v === "number" ? v : undefined));

type Phase = "idle" | "playing" | "done";

interface Game {
  cells: (number | null)[]; // 칸마다 지금 보이는 숫자 (다 누르면 null)
  next: number;
  wait: number[]; // 26~50 을 섞은 순서 — 누른 칸 자리에 채움
}

const fresh = (): Game => ({ cells: shuffle(Array.from({ length: SIZE }, (_, i) => i + 1)), next: 1, wait: shuffle(Array.from({ length: SIZE }, (_, i) => i + SIZE + 1)) });
const BLANK: Game = { cells: Array.from({ length: SIZE }, (_, i) => i + 1), next: 1, wait: [] };
// 이벤트에서만 부름 (렌더 중 시각 읽기 금지 규칙이 map 안 핸들러를 렌더로 오인함)
const clock = () => performance.now();
const sec = (ms: number) => (ms / 1000).toFixed(2);

export function OneToFiftyTool() {
  const [game, setGame] = useState<Game>(BLANK);
  const [phase, setPhase] = useState<Phase>("idle");
  const [startAt, setStartAt] = useState(0);
  const [now, setNow] = useState(0);
  const [record, setRecord] = useState<number | null>(null);
  const best = bestStore.use();
  const [wrong, setWrong] = useState<number | null>(null);

  // 최고 기록 읽기, 다른 화면에 갔다 오면 하던 판은 처음부터
  useEffect(() => {
    const id = setTimeout(() => {
      setPhase((p) => (p === "playing" ? "idle" : p));
    });
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    let raf = 0;
    const tick = () => {
      setNow(performance.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  function start() {
    setGame(fresh());
    setRecord(null);
    const t = performance.now();
    setStartAt(t);
    setNow(t);
    setPhase("playing");
  }

  function press(i: number) {
    if (phase !== "playing") return;
    const n = game.cells[i];
    if (n !== game.next) {
      setWrong(i);
      setTimeout(() => setWrong((w) => (w === i ? null : w)), 200);
      return;
    }
    const cells = [...game.cells];
    cells[i] = n <= LAST - SIZE ? game.wait[n - 1] : null;
    setGame({ ...game, cells, next: n + 1 });
    if (n === LAST) {
      const ms = clock() - startAt;
      setRecord(ms);
      setPhase("done");
      if (best === null || ms < best) {
        bestStore.set(ms);
      }
    }
  }

  const elapsed = phase === "playing" ? now - startAt : (record ?? 0);

  return (
      <Section title="게임" action={phase === "playing" && <Button size="sm" variant="outline" onClick={start}>다시 하기</Button>}>
        <div className="mx-auto flex w-full max-w-[360px] flex-col gap-group">
          <div className="flex items-baseline justify-between text-sm">
            <span>
              다음 <span className="font-mono text-lg font-semibold tabular-nums">{phase === "done" ? "-" : game.next}</span>
            </span>
            <span className="font-mono text-lg font-semibold tabular-nums" aria-live="off">{sec(elapsed)}초</span>
          </div>
          <div className="relative grid grid-cols-5 gap-tight">
            {game.cells.map((n, i) => (
              <button
                key={i}
                type="button"
                disabled={phase !== "playing" || n === null}
                onPointerDown={(e) => {
                  e.preventDefault();
                  press(i);
                }}
                className={cn(
                  "flex aspect-square items-center justify-center rounded-md border font-mono text-xl font-semibold select-none touch-manipulation transition-colors tabular-nums",
                  // 테두리·바탕은 하나만 (cn 은 충돌을 정리하지 않아 틀린 칸 빨강이 안 보였음)
                  n === null ? "border-transparent"
                  : wrong === i ? "border-danger bg-danger-soft"
                  : n > SIZE ? "border-primary-text/30 bg-primary-soft" : "bg-background",
                  phase === "playing" && n !== null && wrong !== i && "cursor-pointer hover:bg-muted",
                )}
              >
                {phase === "idle" ? "" : n}
              </button>
            ))}
            {phase !== "playing" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-inline rounded-md bg-background/80 text-center">
                {phase === "done" ? (
                  <>
                    <span className="font-mono text-3xl font-bold tabular-nums">{sec(record ?? 0)}초</span>
                    <span className="text-sm">{best !== null && record !== null && record <= best ? "최고 기록이에요!" : "다시 해서 기록을 줄여 보세요."}</span>
                    <Button size="sm" onClick={start}>다시 하기</Button>
                  </>
                ) : (
                  <Button size="sm" onClick={start}>시작</Button>
                )}
              </div>
            )}
          </div>
          <InfoList items={[["최고 기록", best === null ? "-" : `${sec(best)}초`]]} />
        </div>
      </Section>
    
  );
}
