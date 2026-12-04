"use client";

import { InfoList } from "@/components/kit/info-list";
import { isObject, localValue, useNow } from "@/lib/local-value";
import { useEffect, useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";


type Level = "easy" | "normal" | "hard";

const LEVELS: { key: Level; label: string; cols: number; pairs: number }[] = [
  { key: "easy", label: "4×4", cols: 4, pairs: 8 },
  { key: "normal", label: "5×6", cols: 5, pairs: 15 },
  { key: "hard", label: "6×6", cols: 6, pairs: 18 },
];

const SYMBOLS = ["🍎", "🍌", "🍇", "🍓", "🍒", "🍑", "🍍", "🥝", "🍋", "🍉", "🥕", "🌽", "🍄", "🌵", "🌻", "🐶", "🐱", "🐻"];
const bestStore = localValue<Record<string, number>>("memory-card:best", {}, (v) => (isObject(v) ? (Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number")) as Record<string, number>) : undefined));

interface Board {
  level: Level;
  cards: string[];
  matched: boolean[];
  open: number[]; // 지금 뒤집힌(아직 짝 확인 전) 카드
  moves: number;
  startAt: number | null;
  endAt: number | null;
}

function deal(level: Level): Board {
  const { pairs } = LEVELS.find((l) => l.key === level)!;
  const picks = shuffle(SYMBOLS).slice(0, pairs);
  const cards = shuffle([...picks, ...picks]);
  return { level, cards, matched: cards.map(() => false), open: [], moves: 0, startAt: null, endAt: null };
}

// 이벤트에서만 부름 (렌더 중 시각 읽기 금지 규칙이 map 안 핸들러를 렌더로 오인함)
const clock = () => Date.now();
const sec = (ms: number) => `${(ms / 1000).toFixed(1)}초`;

export function MemoryCardTool() {
  const [board, setBoard] = useState<Board | null>(null);
  const best = bestStore.use();
  const now = useNow(100);

  // 첫 판·최고 기록 — 난수는 브라우저에서만, 다른 화면에 갔다 와도 하던 판 유지
  useEffect(() => {
    const id = setTimeout(() => {
      setBoard((b) => b ?? deal("easy"));
    });
    return () => clearTimeout(id);
  }, []);

  // 짝이 아닌 두 장은 잠깐 보여주고 덮음
  useEffect(() => {
    if (!board || board.open.length < 2) return;
    const id = setTimeout(() => setBoard((b) => b && { ...b, open: [] }), 700);
    return () => clearTimeout(id);
  }, [board]);

  const level = LEVELS.find((l) => l.key === (board?.level ?? "easy"))!;

  function flip(i: number) {
    if (!board || board.matched[i] || board.open.includes(i) || board.open.length >= 2 || board.endAt) return;
    const t = clock();
    const startAt = board.startAt ?? t;
    if (board.open.length === 0) return setBoard({ ...board, open: [i], startAt });
    const [first] = board.open;
    const moves = board.moves + 1;
    if (board.cards[first] !== board.cards[i]) return setBoard({ ...board, open: [first, i], moves, startAt });
    const matched = board.matched.map((m, k) => m || k === first || k === i);
    const done = matched.every(Boolean);
    setBoard({ ...board, matched, open: [], moves, startAt, endAt: done ? t : null });
    if (done) {
      const ms = t - startAt;
      const old = best[board.level];
      if (old == null || ms < old) {
        bestStore.set({ ...best, [board.level]: ms });
      }
    }
  }

  const elapsed = board?.startAt ? (board.endAt ?? now ?? board.startAt) - board.startAt : 0;
  const found = board ? board.matched.filter(Boolean).length / 2 : 0;

  return (
      <Section title="게임" action={<Button size="sm" variant={board?.endAt ? "default" : "outline"} onClick={() => setBoard(deal(level.key))}>새 게임</Button>}
      >
        <div className="flex flex-wrap items-center gap-inline">
          {LEVELS.map((l) => (
            <Button key={l.key} size="sm" variant="outline" aria-pressed={level.key === l.key} onClick={() => setBoard(deal(l.key))}>{l.label}</Button>
          ))}
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-col gap-group">
          <div className="flex items-baseline justify-between text-sm">
            <span>찾은 짝 <span className="font-mono font-semibold tabular-nums">{found}/{level.pairs}</span></span>
            <span>뒤집기 <span className="font-mono font-semibold tabular-nums">{board?.moves ?? 0}</span></span>
            <span className="font-mono font-semibold tabular-nums">{sec(elapsed)}</span>
          </div>
          {board?.endAt && <p className="text-center text-sm font-medium" aria-live="polite">다 찾았어요! {sec(elapsed)} · {board.moves}번 뒤집었어요.</p>}
          <div className="grid gap-tight" style={{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` }}>
            {(board?.cards ?? Array.from({ length: level.pairs * 2 }, () => "")).map((card, i) => {
              const shown = board && (board.matched[i] || board.open.includes(i));
              return (
                <button
                  key={`${board?.level}-${i}`}
                  type="button"
                  aria-label={shown ? card : `${i + 1}번 카드`}
                  disabled={!board || Boolean(board.matched[i])}
                  onClick={() => flip(i)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-md border text-2xl select-none touch-manipulation transition-colors",
                    shown ? "bg-background" : "cursor-pointer border-primary-text/30 bg-primary-soft hover:bg-primary-soft",
                    board?.matched[i] && "opacity-60",
                  )}
                >
                  {shown ? card : ""}
                </button>
              );
            })}
          </div>
          <InfoList items={LEVELS.map((l): [string, string] => [`최고 기록 ${l.label}`, best[l.key] == null ? "-" : sec(best[l.key]!)])} />
        </div>
      </Section>
    
  );
}
