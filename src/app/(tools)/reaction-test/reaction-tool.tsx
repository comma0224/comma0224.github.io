"use client";

import { useEffect, useRef, useState } from "react";
import { InfoList } from "@/components/kit/info-list";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { isObject, localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";

type Mode = "reaction" | "click";
type Phase = "idle" | "waiting" | "go" | "early" | "shown";

const ROUNDS = 5;
const DURATIONS = [5, 10] as const;
const MODES = [{ value: "reaction", label: "반응속도" }, { value: "click", label: "클릭 속도" }] as const;
const DURATION_OPTIONS = DURATIONS.map((s) => ({ value: String(s), label: `${s}초` }));
const PAD = "flex h-64 w-full cursor-pointer touch-manipulation flex-col items-center justify-center gap-inline rounded-md border select-none";
const IDLE = "bg-muted hover:bg-accent";

const reactionBest = localValue<number | null>("reaction-test:best", null, (v) => (typeof v === "number" ? v : undefined));
const clickBest = localValue<Record<string, number>>("reaction-test:cps", {}, (v) => (isObject(v) ? (Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === "number")) as Record<string, number>) : undefined));

/** 누르는 칸 — 포인터는 누르는 순간, 키보드는 Space·Enter */
function Pad({ onHit, className, children }: { onHit: () => void; className: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onHit();
      }}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) onHit();
      }}
      className={cn(PAD, className)}
    >
      {children}
    </button>
  );
}

function ReactionTest() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [times, setTimes] = useState<number[]>([]);
  const best = reactionBest.use();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const goAt = useRef(0);

  // 기다리는 중에 다른 탭으로 가면 숨은 동안 초록이 돼 돌아온 시간까지 재므로 이번 회차는 처음부터
  useEffect(() => {
    const onHide = () => {
      if (!document.hidden) return;
      clearTimeout(timer.current);
      setPhase((p) => (p === "waiting" || p === "go" ? "idle" : p));
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);

  const done = times.length >= ROUNDS;
  const average = times.length ? Math.round(times.reduce((s, t) => s + t, 0) / times.length) : 0;

  function hit() {
    if (phase === "waiting") {
      clearTimeout(timer.current);
      return setPhase("early");
    }
    if (phase === "go") {
      const next = [...times, Math.round(performance.now() - goAt.current)];
      setTimes(next);
      setPhase("shown");
      if (next.length === ROUNDS) {
        const avg = Math.round(next.reduce((s, x) => s + x, 0) / ROUNDS);
        if (best === null || avg < best) reactionBest.set(avg);
      }
      return;
    }
    // 대기 시작 — 1.5~4초 뒤 초록
    if (done) setTimes([]);
    setPhase("waiting");
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
    }, 1500 + Math.random() * 2500);
  }

  const last = times[times.length - 1];
  const text: Record<Phase, [string, string]> = {
    idle: ["눌러서 시작", `${ROUNDS}번 평균`],
    waiting: ["기다려요…", ""],
    go: ["지금!", ""],
    early: ["너무 빨라요..", "다시 눌러서 이번 회차를 다시 해요"],
    shown: [`${last}ms`, done ? `평균 ${average}ms · 눌러서 다시 시작` : `눌러서 다음 (${times.length}/${ROUNDS})`],
  };

  return (
    <>
      <Pad onHit={hit} className={phase === "waiting" ? "border-danger-border bg-danger-soft text-danger" : phase === "go" ? "border-primary bg-primary text-primary-foreground" : IDLE}>
        <span className="font-mono text-3xl font-bold tabular-nums">{text[phase][0]}</span>
        <span className="text-sm">{text[phase][1]}</span>
      </Pad>
      <InfoList
        items={[
          ...Array.from({ length: ROUNDS }, (_, i): [string, string] => [`${i + 1}회`, times[i] ? `${times[i]}ms` : "-"]),
          ["평균", times.length ? `${average}ms` : "-"],
          ["최고 평균", best === null ? "-" : `${best}ms`],
        ]}
      />
    </>
  );
}

function ClickTest() {
  const [seconds, setSeconds] = useState<number>(5);
  const [count, setCount] = useState(0);
  const countRef = useRef(0);
  const [startAt, setStartAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const best = clickBest.use();

  // 진행 중에는 남은 시간을 그리고, 시간이 다 되면 끝냄
  useEffect(() => {
    if (startAt === null) return;
    let raf = 0;
    const tick = () => {
      const t = performance.now();
      if (t - startAt >= seconds * 1000) {
        const cps = Math.round((countRef.current / seconds) * 100) / 100;
        setStartAt(null);
        setResult(cps);
        const all = clickBest.get();
        if (!(all[seconds] >= cps)) clickBest.set({ ...all, [seconds]: cps });
        return;
      }
      setNow(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [startAt, seconds]);

  const running = startAt !== null;
  const left = running ? Math.max(0, seconds - (now - startAt) / 1000) : seconds;

  function hit() {
    if (running) return setCount(++countRef.current);
    if (result !== null) {
      // 끝난 직후 실수로 누른 건 무시하고 다음 판 준비
      setResult(null);
      setCount((countRef.current = 0));
      return;
    }
    setCount((countRef.current = 1));
    const t = performance.now();
    setNow(t);
    setStartAt(t);
  }

  return (
    <>
      <Segmented
        label="시간"
        options={DURATION_OPTIONS}
        value={String(seconds)}
        onChange={(v) => {
          if (running) return;
          setSeconds(Number(v));
          setCount((countRef.current = 0));
          setResult(null);
        }}
      />
      <Pad onHit={hit} className={running ? "border-primary-text bg-primary-soft" : IDLE}>
        <span className="font-mono text-3xl font-bold tabular-nums">{result !== null ? `${result} CPS` : running ? count : "눌러서 시작"}</span>
        <span className="text-sm">{result !== null ? `${seconds}초 동안 ${count}번 · 눌러서 다시` : running ? `${left.toFixed(1)}초` : `${seconds}초`}</span>
      </Pad>
      <InfoList items={DURATIONS.map((s): [string, string] => [`최고 기록 (${s}초)`, best[s] === undefined ? "-" : `${best[s]} CPS`])} />
    </>
  );
}

export function ReactionTool() {
  const [mode, setMode] = useState<Mode>("reaction");
  return (
    <Section title={mode === "reaction" ? "반응속도" : "클릭 속도"} action={<Segmented label="방식" options={MODES} value={mode} onChange={setMode} />}>
      {mode === "reaction" ? <ReactionTest /> : <ClickTest />}
    </Section>
  );
}
