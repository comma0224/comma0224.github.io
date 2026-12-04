"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { Notice } from "@/components/kit/notice";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";
import { localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { addTile, canMove, type Dir, newBoard, settle, SIZE, slide, type Tile, toBoard } from "./board";
import css from "./game.module.css";

interface Game { tiles: Tile[]; score: number }

const bestStore = localValue("game-2048:best", 0, (v) => (typeof v === "number" ? v : undefined));
const KEYS: Record<string, Dir> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right",
};

// 숫자가 클수록 진한 메인 색 (토큰 색만)
function tileClass(v: number) {
  if (v <= 4) return "border bg-background";
  if (v <= 16) return "border border-primary-text/30 bg-primary-soft text-primary-text";
  if (v <= 64) return "border border-primary-text bg-primary-soft text-primary-text";
  if (v <= 256) return "bg-primary/60 text-primary-foreground";
  if (v <= 1024) return "bg-primary/80 text-primary-foreground";
  return "bg-primary text-primary-foreground";
}

export function GameTool() {
  // 난수는 브라우저에서만 — 처음 그린 뒤 판을 만든다
  const [game, setGame] = useState<Game | null>(null);
  const [prev, setPrev] = useState<Game | null>(null);
  const [keepGoing, setKeepGoing] = useState(false);
  const best = bestStore.use();
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setGame((g) => g ?? { tiles: newBoard(), score: 0 }));
    return () => clearTimeout(id);
  }, []);

  const board = useMemo(() => (game ? toBoard(game.tiles) : []), [game]);
  const won = board.some((v) => v >= 2048);
  const over = !!game && !canMove(game.tiles);
  // id 순으로 그려 DOM 순서가 바뀌지 않게 (순서가 바뀌면 이동 transition 이 끊김)
  const tiles = useMemo(() => [...(game?.tiles ?? [])].sort((a, b) => a.id - b.id), [game]);

  function move(dir: Dir) {
    if (!game || over || (won && !keepGoing)) return;
    const r = slide(game.tiles, dir);
    if (!r.moved) return;
    const next = { tiles: addTile(r.tiles), score: game.score + r.gained };
    setPrev({ tiles: settle(game.tiles), score: game.score });
    setGame(next);
    if (next.score > best) bestStore.set(next.score);
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const dir = KEYS[e.code];
    if (!dir || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    move(dir);
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  function restart() {
    setGame({ tiles: newBoard(), score: 0 });
    setPrev(null);
    setKeepGoing(false);
  }

  return (
    <Section
      title="게임"
      action={
        <div className="flex items-center gap-inline">
          <Button size="sm" variant="ghost" disabled={!prev} onClick={() => { setGame(prev); setPrev(null); }}>되돌리기</Button>
          <Button size="sm" variant={over ? "default" : "outline"} onClick={restart}>새 게임</Button>
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-group">
        <StatTiles items={[["점수", num(game?.score ?? 0)], ["최고", num(best)]]} />
        <div
          aria-label="2048 판"
          className="relative touch-none rounded-md border bg-muted p-inline select-none"
          onPointerDown={(e) => (start.current = { x: e.clientX, y: e.clientY })}
          onPointerUp={(e) => {
            if (!start.current) return;
            const dx = e.clientX - start.current.x;
            const dy = e.clientY - start.current.y;
            start.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
          }}
        >
          <div className="grid grid-cols-4 gap-inline">
            {Array.from({ length: SIZE * SIZE }, (_, i) => <div key={i} className="aspect-square rounded-md bg-background/60" />)}
          </div>
          <div className={css.layer}>
            {tiles.map((t) => (
              <div
                key={t.id}
                data-state={t.state}
                className={cn(css.tile, t.state === "gone" ? "z-0" : "z-10")}
                style={{ transform: `translate(calc(${t.cell % SIZE} * (100% + var(--spacing-inline))), calc(${Math.floor(t.cell / SIZE)} * (100% + var(--spacing-inline))))` }}
              >
                <div className={cn("flex size-full items-center justify-center rounded-md font-mono font-bold tabular-nums", t.value >= 1024 ? "text-xl @md:text-2xl" : t.value >= 128 ? "text-2xl @md:text-3xl" : "text-3xl @md:text-4xl", tileClass(t.value))}>
                  {t.value}
                </div>
              </div>
            ))}
          </div>
        </div>
        {won && !keepGoing && !over && (
          <Notice variant="info" className="flex flex-wrap items-center gap-inline">
            2048 을 만들었어요!
            <Button size="sm" variant="outline" className="ml-auto" onClick={() => setKeepGoing(true)}>계속하기</Button>
          </Notice>
        )}
        {over && <Notice>더 움직일 곳이 없어요.. 점수 {num(game.score)}점</Notice>}
      </div>
    </Section>
  );
}
