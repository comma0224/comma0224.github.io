"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { IntInput } from "@/components/kit/int-input";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";

type Mark = "fixed" | "excluded";
const NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);
const PICK = 6;
const MAX_FIXED = 5;
const MAX_GAMES = 10;
const GAME_NAMES = "ABCDEFGHIJ";
const MARKS = [{ value: "fixed", label: "고정" }, { value: "excluded", label: "제외" }] as const;
const markClass: Record<Mark, string> = {
  fixed: "border-primary-text bg-primary-soft text-primary-text",
  excluded: "bg-muted text-muted-foreground line-through",
};

export function LottoTool() {
  const [mark, setMark] = useState<Mark>("fixed");
  const [marks, setMarks] = useState<Record<number, Mark>>({});
  const [games, setGames] = useState(5);
  const [result, setResult] = useState<number[][]>([]);

  const fixed = NUMBERS.filter((n) => marks[n] === "fixed");
  const excluded = NUMBERS.filter((n) => marks[n] === "excluded");
  const pool = NUMBERS.filter((n) => !marks[n]);

  function toggle(n: number) {
    const next = { ...marks };
    if (marks[n] === mark) delete next[n];
    else next[n] = mark;
    const nextFixed = NUMBERS.filter((k) => next[k] === "fixed").length;
    if (nextFixed > MAX_FIXED) return toast(`고정 번호는 ${MAX_FIXED}개까지 고를 수 있어요..`, "warning");
    if (NUMBERS.filter((k) => !next[k]).length < PICK - nextFixed) return toast("뽑을 번호가 모자라요.. 제외를 줄여 주세요", "warning");
    setMarks(next);
  }

  const make = () => setResult(Array.from({ length: games }, () => [...fixed, ...shuffle(pool).slice(0, PICK - fixed.length)].sort((a, b) => a - b)));
  const text = result.map((g, i) => `${GAME_NAMES[i]}: ${g.join(", ")}`).join("\n");

  return (
    <Columns>
      <Section title="번호판" action={<Button size="sm" variant="ghost" disabled={!fixed.length && !excluded.length} onClick={() => setMarks({})}>초기화</Button>}>
        <Segmented label="표시" options={MARKS} value={mark} onChange={setMark} />
        <div className="grid max-w-md grid-cols-9 gap-tight">
          {NUMBERS.map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n}번${marks[n] ? ` ${marks[n] === "fixed" ? "고정" : "제외"}` : ""}`}
              aria-pressed={!!marks[n]}
              onClick={() => toggle(n)}
              className={cn("flex aspect-square cursor-pointer items-center justify-center rounded-md border font-mono text-sm tabular-nums transition-colors", marks[n] ? markClass[marks[n]] : "hover:bg-muted")}
            >
              {n}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">고정 {fixed.length ? fixed.join(", ") : "-"} · 제외 {excluded.length ? excluded.join(", ") : "-"}</p>
      </Section>

      <Section title="결과" action={<CopyButton text={text} />}>
        <div className="flex flex-wrap items-center gap-inline text-sm">
          <label className="flex items-center gap-inline"><IntInput aria-label="게임 수" min={1} max={MAX_GAMES} value={games} onChange={setGames} />게임</label>
          <Button size="sm" onClick={make}>생성</Button>
        </div>
        {result.length > 0 && (
          <ol className="flex flex-col gap-inline">
            {result.map((game, i) => (
              <li key={i} className="flex items-center gap-inline">
                <span className="w-4 shrink-0 font-mono text-xs text-muted-foreground">{GAME_NAMES[i]}</span>
                <span className="flex flex-wrap gap-tight">
                  {game.map((n) => (
                    <span key={n} className={cn("flex size-8 items-center justify-center rounded-full border font-mono text-sm font-semibold tabular-nums", marks[n] === "fixed" && markClass.fixed)}>{n}</span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </Columns>
  );
}
