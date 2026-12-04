"use client";

import { pad2 } from "@/lib/format";
import { useNow } from "@/lib/local-value";
import { useEffect, useEffectEvent, useState } from "react";
import { colOf, type Difficulty, generate, PEERS, rowOf } from "./sudoku";
import { Notice } from "@/components/kit/notice";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";


const DIFFICULTIES: { key: Difficulty; label: string }[] = [
  { key: "easy", label: "쉬움" },
  { key: "normal", label: "보통" },
  { key: "hard", label: "어려움" },
];

interface Game {
  puzzle: number[];
  solution: number[];
  startedAt: number;
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${pad2(s % 60)}`;
};

export function SudokuTool() {
  const now = useNow(1000);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [game, setGame] = useState<Game | null>(null);
  const [values, setValues] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [doneMs, setDoneMs] = useState<number | null>(null);

  // 문제가 없으면 만든다(어려움도 수십 ms) — 화면을 떠났다 오면 처음부터
  useEffect(() => {
    if (game) return;
    const id = setTimeout(() => {
      const g = generate(difficulty);
      setGame({ ...g, startedAt: Date.now() });
      setValues(g.puzzle);
      setSelected(null);
      setDoneMs(null);
    });
    return () => clearTimeout(id);
  }, [game, difficulty]);

  const conflicts = new Set(values.flatMap((v, i) => (v && PEERS[i].some((j) => values[j] === v) ? [i] : [])));
  const solved = game !== null && values.every((v, i) => v === game.solution[i]);

  function newGame(d = difficulty) {
    setDifficulty(d);
    setGame(null);
  }

  function put(value: number) {
    if (!game || selected === null || game.puzzle[selected] || doneMs !== null) return;
    const next = values.with(selected, value);
    setValues(next);
    if (next.every((v, i) => v === game.solution[i])) setDoneMs(Date.now() - game.startedAt);
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^Digit[1-9]$|^Numpad[1-9]$/.test(e.code)) put(Number(e.code.at(-1)));
    else if (["Backspace", "Delete", "Digit0", "Numpad0"].includes(e.code)) put(0);
    else if (e.code.startsWith("Arrow") && selected !== null) {
      const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.code] ?? 0;
      const next = selected + d;
      if (next < 0 || next > 80 || (Math.abs(d) === 1 && rowOf(next) !== rowOf(selected))) return;
      setSelected(next);
    } else return;
    e.preventDefault();
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const elapsed = doneMs ?? (game && now !== null ? Math.max(0, now - game.startedAt) : 0);
  const selectedValue = selected === null ? 0 : values[selected];

  return (
      <Section title="게임" action={<Button size="sm" variant={solved ? "default" : "outline"} onClick={() => newGame()}>새 게임</Button>}>
        <div className="flex flex-wrap items-center gap-inline">
          {DIFFICULTIES.map((d) => (
            <Button key={d.key} size="sm" variant="outline" aria-pressed={difficulty === d.key} onClick={() => newGame(d.key)}>{d.label}</Button>
          ))}
          <span className="ml-auto font-mono text-sm text-muted-foreground tabular-nums">{clock(elapsed)}</span>
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-col gap-group">
          <div className="grid aspect-square grid-cols-9 overflow-hidden rounded-md border-2 border-foreground/60">
            {Array.from({ length: 81 }, (_, i) => {
              const value = values[i] ?? 0;
              const given = Boolean(game?.puzzle[i]);
              const peer = selected !== null && PEERS[selected].includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`${rowOf(i) + 1}행 ${colOf(i) + 1}열 ${value || "빈 칸"}`}
                  aria-pressed={selected === i}
                  disabled={!game}
                  onClick={() => setSelected(i)}
                  className={cn(
                    "flex items-center justify-center text-lg tabular-nums @md:text-xl",
                    colOf(i) % 3 === 2 && colOf(i) < 8 ? "border-r-2 border-r-foreground/60" : colOf(i) < 8 && "border-r",
                    rowOf(i) % 3 === 2 && rowOf(i) < 8 ? "border-b-2 border-b-foreground/60" : rowOf(i) < 8 && "border-b",
                    // cn 은 충돌을 정리하지 않아 글자색은 하나만 (둘 다 주면 겹친 숫자가 빨갛게 안 됐음)
                    given && "font-semibold",
                    conflicts.has(i) ? "text-danger" : given ? "text-foreground" : "text-primary-text",
                    selected === i ? "bg-primary-soft" : value && value === selectedValue ? "bg-primary-soft" : peer ? "bg-muted" : "bg-background",
                    game && "cursor-pointer",
                  )}
                >
                  {value || ""}
                </button>
              );
            })}
          </div>
          {!game && <p className="text-center text-sm text-muted-foreground">문제를 만들고 있어요.</p>}
          <div className="grid grid-cols-5 gap-inline">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <Button key={n} variant="outline" className="font-mono" onClick={() => put(n)}>
                {n}
                <span className="sr-only"> 넣기</span>
              </Button>
            ))}
            <Button variant="outline" onClick={() => put(0)}>지우기</Button>
          </div>
          {solved && doneMs !== null && <Notice variant="info">다 풀었어요! {clock(doneMs)} 걸렸어요.</Notice>}
        </div>
      </Section>
    
  );
}
