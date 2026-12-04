"use client";

import { useEffect, useState } from "react";
import { StatTiles } from "@/components/kit/stat-tiles";
import { ProgressBar } from "@/components/progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { shuffle } from "@/lib/random";
import { cn } from "@/lib/utils";
import { KeyboardPanel } from "./keyboard-panel";
import { Result } from "./result";
import { ENGLISH, KOREAN } from "./sentences";
import { ENGLISH_LONG, ENGLISH_WORDS, KOREAN_LONG, KOREAN_WORDS } from "./texts";
import { addMisses, correctKeys, countCorrect, formatSpeed, formatTime, type Lang, type Misses, nextLabel, perMinute } from "./typing";


type Kind = "words" | "short" | "long";

interface Done {
  keys: number;
  ms: number;
  correct: number;
  total: number;
}

const COUNT: Record<Exclude<Kind, "long">, number> = { words: 30, short: 10 };
const UNIT: Record<Kind, string> = { words: "낱말", short: "문장", long: "줄" };
const longTexts = (lang: Lang) => (lang === "ko" ? KOREAN_LONG : ENGLISH_LONG);

function makeQueue(kind: Kind, lang: Lang, text: number) {
  if (kind === "long") return longTexts(lang)[text].lines;
  const pool = kind === "words" ? (lang === "ko" ? KOREAN_WORDS : ENGLISH_WORDS) : lang === "ko" ? KOREAN : ENGLISH;
  return shuffle(pool).slice(0, COUNT[kind]);
}

// 따라 칠 글 — 바르게 친 글자는 진하게, 틀린 글자는 빨강, 칠 자리는 밑줄
function Target({ text, input, composing }: { text: string; input: string; composing: boolean }) {
  return (
    <p className="rounded-md border px-group py-group font-mono text-lg leading-relaxed break-keep text-muted-foreground" aria-label="따라 칠 글">
      {[...text].map((ch, i) => {
        const typed = input[i];
        const pending = typed === undefined || (composing && i === input.length - 1);
        return (
          <span
            key={i}
            className={cn(
              pending ? (i === input.length ? "underline decoration-primary decoration-2 underline-offset-4" : "") : typed === ch ? "text-gray-900" : "rounded-md bg-danger-soft text-danger",
            )}
          >
            {ch}
          </span>
        );
      })}
    </p>
  );
}

// 낱말·짧은 글·긴 글 — 입력칸에 따라 친다. 낱말은 Space·Enter, 짧은 글은 끝까지 치면, 긴 글은 Enter(또는 줄 끝 Space)로 넘어간다
export function LineDrill({ kind, lang, best, onRecord, onMissDrill }: {
  kind: Kind;
  lang: Lang;
  best: number | null;
  onRecord: (speed: number) => void;
  onMissDrill: (labels: string[]) => void;
}) {
  const [text, setText] = useState(0);
  const [queue, setQueue] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [composing, setComposing] = useState(false);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [done, setDone] = useState<Done[]>([]);
  const [misses, setMisses] = useState<Misses>({});
  const [stopped, setStopped] = useState(false);
  const [newBest, setNewBest] = useState(false);

  function begin(t = text) {
    setText(t);
    setQueue(makeQueue(kind, lang, t));
    setIndex(0);
    setInput("");
    setStartAt(null);
    setDone([]);
    setMisses({});
    setStopped(false);
    setNewBest(false);
    document.getElementById("typing-input")?.focus();
  }

  // 다른 화면에 갔다 와도(effect 재실행) 하던 글은 그대로
  useEffect(() => {
    const id = setTimeout(() => setQueue((q) => (q.length ? q : makeQueue(kind, lang, 0))));
    return () => clearTimeout(id);
  }, [kind, lang]);

  useEffect(() => {
    if (startAt === null) return;
    const id = setInterval(() => setNow(performance.now()), 200);
    return () => clearInterval(id);
  }, [startAt]);

  const target = queue[index] ?? "";
  const finished = queue.length > 0 && (stopped || done.length >= queue.length);
  const totalKeys = done.reduce((s, d) => s + d.keys, 0);
  const totalMs = done.reduce((s, d) => s + d.ms, 0);
  const totalChars = done.reduce((s, d) => s + d.total, 0);
  const accuracy = totalChars ? Math.round((done.reduce((s, d) => s + d.correct, 0) / totalChars) * 100) : 0;
  const lineMs = startAt !== null && now > startAt ? now - startAt : 0;
  const liveSpeed = lineMs ? perMinute(correctKeys(input, target), lineMs) : done.length ? perMinute(done[done.length - 1].keys, done[done.length - 1].ms) : 0;
  const average = perMinute(totalKeys, totalMs);

  function finish(all: Done[]) {
    const speed = perMinute(all.reduce((s, d) => s + d.keys, 0), all.reduce((s, d) => s + d.ms, 0));
    if (all.length && (best === null || speed > best)) {
      setNewBest(true);
      onRecord(speed);
    }
  }

  function next(typed: string) {
    const ms = startAt === null ? 0 : performance.now() - startAt;
    const all = [...done, { keys: correctKeys(typed, target), ms, correct: countCorrect(typed, target), total: Math.max(typed.length, target.length) }];
    setDone(all);
    setMisses(addMisses(misses, typed, target));
    setInput("");
    setStartAt(null);
    setIndex(index + 1);
    if (all.length === queue.length) finish(all);
  }

  function stop() {
    setStopped(true);
    finish(done);
  }

  function change(value: string, isComposing: boolean) {
    if (finished) return;
    // 앞 줄을 끝내고 친 띄어쓰기는 버림
    if (value === " " && !target.startsWith(" ")) return;
    if (startAt === null && value) {
      const t = performance.now();
      setStartAt(t);
      setNow(t);
    }
    setInput(value);
    if (isComposing) return;
    const trimmed = value.trimEnd();
    if (kind === "words") {
      if (value !== trimmed && trimmed) next(trimmed);
    } else if (kind === "short") {
      // 끝까지 쳤고 조합 중인 글자가 없으면 다음 문장
      if (value.length >= target.length && trimmed.length >= target.length) next(value.slice(0, Math.max(target.length, trimmed.length)));
    } else if (value.length > target.length && value.endsWith(" ")) {
      next(trimmed);
    }
  }

  const label = nextLabel(target, input, composing);
  const keyLabel = label === "end" ? (kind === "words" ? "space" : "enter") : label;
  const lines = longTexts(lang);
  const progress = `${Math.min(done.length + 1, queue.length)} / ${queue.length || (kind === "long" ? lines[text].lines.length : COUNT[kind])}${kind === "long" ? "줄" : ""}`;

  const input_ = (
    <Input
      id="typing-input"
      aria-label="입력"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      className={cn("font-mono text-lg", kind === "words" && "text-center")}
      
      value={input}
      onPaste={(e) => e.preventDefault()}
      onCompositionStart={() => setComposing(true)}
      onCompositionEnd={(e) => {
        setComposing(false);
        change(e.currentTarget.value, false);
      }}
      onChange={(e) => change(e.target.value, (e.nativeEvent as InputEvent).isComposing)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.nativeEvent.isComposing && input.trim()) {
          e.preventDefault();
          next(kind === "words" ? input.trim() : input);
        }
      }}
    />
  );

  return (
    <>
      {kind === "long" && (
        <div className="flex flex-col gap-tight">
          <h3 className="text-sm font-medium">글 고르기</h3>
          <div className="flex flex-wrap items-center gap-inline">
            {lines.map((t, i) => (
              <Button key={t.title} size="sm" variant="outline" aria-pressed={text === i} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={() => begin(i)}>
                {t.title}
                <span className="text-muted-foreground">· {t.author}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {finished ? (
        <Result
          message={done.length
            ? `${done.length}${UNIT[kind]}을 쳤어요! 평균 ${formatSpeed(average)} · 정확도 ${accuracy}%${newBest ? " · 최고 기록이에요!" : ""}`
            : "비어 있어요.."}
          rows={[["평균 타수", formatSpeed(average)], ["정확도", done.length ? `${accuracy}%` : "-"], ["걸린 시간", formatTime(totalMs)], ["최고 타수", best === null ? "-" : formatSpeed(best)]]}
          misses={misses}
          onRetry={() => begin()}
          onMissDrill={onMissDrill}
        />
      ) : (
        <>
          <StatTiles
            items={kind === "long"
              ? [["진행", progress], ["현재 타수", formatSpeed(liveSpeed)], ["정확도", done.length ? `${accuracy}%` : "-"], ["시간", formatTime(totalMs + lineMs)]]
              : [["진행", progress], ["현재 타수", formatSpeed(liveSpeed)], ["평균 타수", formatSpeed(average)], ["정확도", done.length ? `${accuracy}%` : "-"]]}
          />

          {kind === "words" && (
            <>
              <div className="flex flex-col items-center gap-inline rounded-md border px-group py-section">
                <span className="font-mono text-2xl font-semibold">
                  {[...target].map((ch, i) => (
                    <span key={i} className={cn(input[i] !== undefined && !(composing && i === input.length - 1) && input[i] !== ch && "text-danger")}>{ch}</span>
                  ))}
                </span>
                <span className="text-xs text-muted-foreground">다음: {queue.slice(index + 1, index + 5).join(" · ") || "없어요"}</span>
              </div>
              {input_}
            </>
          )}

          {kind === "short" && (
            <>
              <Target text={target} input={input} composing={composing} />
              {input_}
              {queue[index + 1] && <p className="text-xs text-muted-foreground">다음: {queue[index + 1]}</p>}
            </>
          )}

          {kind === "long" && (
            <>
              <ProgressBar value={queue.length ? done.length / queue.length : 0} label="긴 글 진행" />
              <div className="flex flex-col gap-inline rounded-md border px-group py-group font-mono text-lg">
                {queue.slice(Math.max(0, index - 2), index).map((l, i) => <p key={i} className="text-muted-foreground">{l}</p>)}
                <Target text={target} input={input} composing={composing} />
                {input_}
                {queue.slice(index + 1, index + 4).map((l, i) => <p key={i} className="text-muted-foreground">{l}</p>)}
              </div>
              <div className="flex flex-wrap items-center gap-inline">
                <Button size="sm" variant="outline" onClick={stop}>결과 보기</Button>
                <span className="text-xs text-muted-foreground">줄 끝에서 Enter</span>
              </div>
            </>
          )}
        </>
      )}

      <KeyboardPanel lang={lang} label={finished ? null : keyLabel} />
    </>
  );
}
