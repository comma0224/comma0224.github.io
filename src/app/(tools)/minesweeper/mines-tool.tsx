"use client";

import { useState } from "react";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { isObject, localValue, useNow } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { type Cell, chord, emptyBoard, isCleared, LEVELS, openCell, plantMines } from "./board";

type Status = "ready" | "playing" | "won" | "lost";
interface Game { level: string; board: Cell[]; status: Status; startedAt: number; endedAt: number; boom: number } // boom: 터진 칸

const bestStore = localValue<Record<string, number>>("minesweeper:best", {}, (v) => (isObject(v) ? (Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number")) as Record<string, number>) : undefined));
const LEVEL_OPTIONS = LEVELS.map((l) => ({ value: l.key, label: l.label }));
const NUMBER_CLASS = ["", "text-info", "text-chart-3", "text-danger", "text-primary-text", "text-warning", "text-info", "", "text-muted-foreground"];

const clock = () => Date.now(); // 이벤트에서만 부름 (렌더 중 Date.now() 금지 규칙)
const newGame = (level: string): Game => ({ level, board: emptyBoard(LEVELS.find((l) => l.key === level)!), status: "ready", startedAt: 0, endedAt: 0, boom: -1 });

export function MinesTool() {
  const now = useNow(1000);
  const [game, setGame] = useState<Game>(() => newGame("easy"));
  const [flagMode, setFlagMode] = useState(false);
  const best = bestStore.use();

  const level = LEVELS.find((l) => l.key === game.level)!;
  const flags = game.board.filter((c) => c.flag).length;
  const done = game.status === "won" || game.status === "lost";
  const seconds = game.status === "ready" ? 0 : Math.max(0, Math.floor(((done ? game.endedAt : (now ?? game.startedAt)) - game.startedAt) / 1000));

  function finish(board: Cell[], hit: boolean, startedAt: number, boom: number) {
    const endedAt = clock();
    if (hit) return setGame({ ...game, board: board.map((c) => (c.mine && !c.flag ? { ...c, open: true } : c)), status: "lost", startedAt, endedAt, boom });
    if (isCleared(board)) {
      const time = Math.floor((endedAt - startedAt) / 1000);
      if (!(best[level.key] <= time)) bestStore.set({ ...best, [level.key]: time });
      return setGame({ ...game, board: board.map((c) => (c.mine ? { ...c, flag: true } : c)), status: "won", startedAt, endedAt });
    }
    setGame({ ...game, board, status: "playing", startedAt });
  }

  function toggleFlag(i: number) {
    if (done || game.board[i].open) return;
    setGame({ ...game, board: game.board.map((c, j) => (j === i ? { ...c, flag: !c.flag } : c)) });
  }

  function press(i: number) {
    if (done) return;
    const cell = game.board[i];
    if (cell.open) {
      const r = chord(level, game.board, i);
      if (r) finish(r.board, r.hit, game.startedAt, r.hit ? r.board.findIndex((c, j) => c.mine && c.open && !game.board[j].open) : -1);
      return;
    }
    if (flagMode) return toggleFlag(i);
    if (cell.flag) return;
    if (game.status === "ready") {
      const r = openCell(level, plantMines(level, game.board, i), i);
      return finish(r.board, r.hit, clock(), i);
    }
    const r = openCell(level, game.board, i);
    finish(r.board, r.hit, game.startedAt, i);
  }

  return (
    <Section title="게임" action={<Segmented label="난이도" options={LEVEL_OPTIONS} value={game.level} onChange={(l) => setGame(newGame(l))} />}>
      <div className="flex flex-wrap items-center gap-inline text-sm">
        <span className="font-mono tabular-nums">💣 {level.mines - flags}</span>
        <span className="font-mono tabular-nums">⏱ {seconds}초</span>
        {best[level.key] !== undefined && <span className="text-xs text-muted-foreground">최고 {best[level.key]}초</span>}
        <span className="ml-auto flex items-center gap-inline">
          <Button size="sm" variant="outline" className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" aria-pressed={flagMode} onClick={() => setFlagMode(!flagMode)}>🚩 깃발</Button>
          <Button size="sm" variant={done ? "default" : "outline"} onClick={() => setGame(newGame(game.level))}>새 게임</Button>
        </span>
      </div>

      <div className="overflow-x-auto">
        <div role="grid" aria-label="지뢰찾기 판" className="mx-auto grid w-max gap-px rounded-md border bg-border select-none" style={{ gridTemplateColumns: `repeat(${level.cols}, auto)` }} onContextMenu={(e) => e.preventDefault()}>
          {game.board.map((c, i) => {
            const wrongFlag = game.status === "lost" && c.flag && !c.mine; // 진 뒤 지뢰가 없던 깃발
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                aria-label={c.open ? (c.mine ? "지뢰" : `${c.near}`) : wrongFlag ? "잘못 꽂은 깃발" : c.flag ? "깃발" : "닫힌 칸"}
                className={cn(
                  "flex items-center justify-center font-mono font-bold",
                  level.cols > 9 ? "size-7 text-sm" : "size-8 text-base",
                  i === game.boom ? "bg-danger-soft" : c.open ? "bg-background" : "cursor-pointer bg-muted hover:bg-accent",
                  c.open && !c.mine && NUMBER_CLASS[c.near],
                  wrongFlag && "text-danger",
                )}
                onClick={() => press(i)}
                onContextMenu={(e) => { e.preventDefault(); toggleFlag(i); }}
              >
                {c.open ? (c.mine ? "💣" : c.near || "") : wrongFlag ? "✕" : c.flag ? "🚩" : ""}
              </button>
            );
          })}
        </div>
      </div>

      {game.status === "won" && <Notice variant="info">모든 지뢰를 찾았어요! {seconds}초 걸렸어요</Notice>}
      {game.status === "lost" && <Notice>지뢰를 밟았어요..</Notice>}
    </Section>
  );
}
