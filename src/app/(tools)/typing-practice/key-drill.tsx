"use client";

import { useEffect, useRef, useState } from "react";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";
import { randomIndex } from "@/lib/random";
import { cn } from "@/lib/utils";
import { idOfCode, keyFor, labelOf, STAGES } from "./keyboard";
import { KeyboardPanel } from "./keyboard-panel";
import { Result } from "./result";
import { addMisses, formatTime, type Lang, type Misses, perMinute } from "./typing";


interface Item {
  label: string;
  id: string;
  shift: boolean;
}

const COUNT = 40;
const PASS = 90; // 통과 정확도(%)

function makeItems(labels: string[]): Item[] {
  const pool = labels.flatMap((label) => {
    const hit = keyFor(label);
    return hit && hit.id !== "space" ? [{ label, id: hit.id, shift: hit.shift !== null }] : [];
  });
  if (!pool.length) return [];
  const items: Item[] = [];
  while (items.length < COUNT) {
    const pick = pool[randomIndex(pool.length)];
    // 같은 글쇠가 연달아 나오지 않게 (글쇠가 하나뿐이면 그대로)
    if (pool.length > 1 && items.length && items[items.length - 1].label === pick.label) continue;
    items.push(pick);
  }
  return items;
}

const stageLabels = (stage: number, lang: Lang) => [...new Set([...STAGES[stage][lang]].map((c) => labelOf(c, lang)))];

// 자리 연습 — 글쇠 하나씩, 물리 글쇠(code)로 확인해서 한/영 상태와 상관없이 맞춘다. 틀리면 넘어가지 않는다
export function KeyDrill({ lang, custom, passed, onPass, onMissDrill }: {
  lang: Lang;
  custom: string[] | null;
  passed: number[];
  onPass: (stage: number) => void;
  onMissDrill: (labels: string[]) => void;
}) {
  const [stage, setStage] = useState<number | "custom">(custom ? "custom" : 0);
  const [items, setItems] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [misses, setMisses] = useState<Misses>({});
  const [missId, setMissId] = useState<string | null>(null);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [focused, setFocused] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  function begin(s: number | "custom") {
    setStage(s);
    setItems(makeItems(s === "custom" ? custom ?? [] : stageLabels(s, lang)));
    setIndex(0);
    setWrong(0);
    setMisses({});
    setMissId(null);
    setStartAt(null);
    setEndAt(null);
    boxRef.current?.focus();
  }

  // 처음 열 때 무작위 글쇠 (다른 화면에 갔다 와도 하던 것은 그대로)
  useEffect(() => {
    const id = setTimeout(() => setItems((list) => (list.length ? list : makeItems(custom ?? stageLabels(0, lang)))));
    return () => clearTimeout(id);
  }, [custom, lang]);

  useEffect(() => {
    if (startAt === null || endAt !== null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [startAt, endAt]);

  const finished = items.length > 0 && index >= items.length;
  const item = items[index];
  const accuracy = index + wrong ? Math.round((index / (index + wrong)) * 100) : 100;
  const elapsed = startAt === null ? 0 : (endAt ?? now) - startAt;

  function press(e: React.KeyboardEvent) {
    if (finished || !item || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const id = idOfCode(e.code);
    if (!id || id === "caps" || id === "tab") return;
    e.preventDefault();
    const t = Date.now();
    if (startAt === null) {
      setStartAt(t);
      setNow(t);
    }
    if (id === item.id && e.shiftKey === item.shift) {
      setMissId(null);
      setIndex(index + 1);
      if (index + 1 === items.length) {
        setEndAt(t);
        const acc = Math.round(((index + 1) / (index + 1 + wrong)) * 100);
        if (typeof stage === "number" && acc >= PASS) onPass(stage);
      }
    } else {
      setMissId(id);
      setWrong(wrong + 1);
      setMisses(addMisses(misses, "", item.label));
    }
  }

  const stageName = stage === "custom" ? "틀린 글쇠" : STAGES[stage].name;
  const nextStage = typeof stage === "number" && stage < STAGES.length - 1 ? stage + 1 : null;

  return (
    <>
      <div className="flex flex-col gap-tight">
        <h3 className="text-sm font-medium">단계</h3>
        <div className="flex flex-wrap items-center gap-inline">
          {STAGES.map((s, i) => (
            <Button key={s.name} size="sm" variant="outline" aria-pressed={stage === i} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={() => begin(i)}>
              {s.name}
              {passed.includes(i) && <Badge variant="outline">통과</Badge>}
            </Button>
          ))}
          {custom && <Button size="sm" variant="outline" aria-pressed={stage === "custom"} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={() => begin("custom")}>틀린 글쇠</Button>}
        </div>
      </div>

      {finished ? (
        <Result
          message={accuracy >= PASS
            ? `${stageName} 연습을 마쳤어요! 정확도 ${accuracy}%${stage === "custom" ? "" : " — 통과예요."}`
            : `${stageName} 연습을 마쳤어요. 정확도 ${PASS}% 이상이면 통과예요..`}
          rows={[["정확도", `${accuracy}%`], ["틀린 횟수", `${wrong}번`], ["걸린 시간", formatTime(elapsed)], ["타수", `${num(perMinute(items.length, elapsed))}타`]]}
          misses={misses}
          onRetry={() => begin(stage)}
          onMissDrill={onMissDrill}
          extra={nextStage !== null && accuracy >= PASS && <Button size="sm" variant="outline" onClick={() => begin(nextStage)}>다음 단계</Button>}
        />
      ) : (
        <>
          <StatTiles items={[["진행", `${Math.min(index + 1, items.length || COUNT)} / ${items.length || COUNT}`], ["정확도", `${accuracy}%`], ["시간", formatTime(elapsed)], ["틀린 횟수", `${wrong}번`]]} />
          <div
            ref={boxRef}
            tabIndex={0}
            role="textbox"
            aria-label={`자리 연습 — 칠 글쇠 ${item?.label ?? ""}`}
            onKeyDown={press}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            className="flex flex-col items-center gap-inline rounded-md border py-section font-mono outline-none focus-visible:border-primary-text"
          >
            <div className="flex items-center gap-inline">
              {Array.from({ length: 7 }, (_, k) => {
                const i = index - 2 + k;
                const it = items[i];
                return (
                  <span
                    key={k}
                    className={cn(
                      "flex size-10 items-center justify-center rounded-md text-xl @md:size-12",
                      i < index && "text-muted-foreground",
                      i === index && cn("border-2 bg-background text-2xl font-semibold", missId ? "border-danger" : "border-primary-text"),
                      i > index && "text-gray-700",
                    )}
                  >
                    {it?.label ?? ""}
                  </span>
                );
              })}
            </div>
            {!focused && <p className="text-xs text-muted-foreground">눌러서 시작</p>}
          </div>
        </>
      )}

      <KeyboardPanel lang={lang} label={finished ? null : item?.label} miss={missId} />
    </>
  );
}
