"use client";

import { useCallback, useEffect, useState } from "react";
import { clock, Display, useSpaceKey } from "@/components/clock";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { IntInput } from "@/components/kit/int-input";
import { Segmented } from "@/components/kit/segmented";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { beep } from "@/lib/beep";
import { localValue, readFields, useNow } from "@/lib/local-value";

type Phase = "focus" | "short" | "long";
const PHASES = [{ value: "focus", label: "집중" }, { value: "short", label: "짧은 휴식" }, { value: "long", label: "긴 휴식" }] as const;
const DEFAULTS = { focus: 25, short: 5, long: 15, every: 4, auto: true };
const settingsStore = localValue("pomodoro:settings", DEFAULTS, readFields(DEFAULTS));
const FIELDS: [keyof typeof DEFAULTS & ("focus" | "short" | "long" | "every"), string, string, number][] = [
  ["focus", "집중", "분", 90], ["short", "짧은 휴식", "분", 30], ["long", "긴 휴식", "분", 60], ["every", "긴 휴식 간격", "회마다", 10],
];

export function PomodoroTool() {
  const settings = settingsStore.use();
  const [phase, setPhase] = useState<Phase>("focus");
  const [endsAt, setEndsAt] = useState<number | null>(null); // 도는 중 끝나는 시각
  const [left, setLeft] = useState<number | null>(null); // 남은 시간 — 도는 중엔 시작할 때 값(null = 처음부터)
  const [done, setDone] = useState(0);

  const running = endsAt !== null;
  const now = useNow(running ? 250 : null);
  const duration = settings[phase] * 60_000;
  const remaining = running ? Math.min(left ?? duration, Math.max(0, endsAt - (now ?? 0))) : (left ?? duration);
  const display = clock(Math.ceil(remaining / 1000) * 1000).replace(/^00:/, "");

  // 단계 끝 → 다음 단계(집중을 every 번 마치면 긴 휴식)
  const finish = useCallback((skipped: boolean) => {
    const count = phase === "focus" && !skipped ? done + 1 : done;
    const next: Phase = phase !== "focus" ? "focus" : !skipped && count % settings.every === 0 ? "long" : "short";
    setDone(count);
    setPhase(next);
    const auto = settings.auto && !skipped;
    setLeft(auto ? settings[next] * 60_000 : null);
    setEndsAt(auto ? Date.now() + settings[next] * 60_000 : null);
    if (!skipped) {
      beep();
      toast(next === "focus" ? "휴식이 끝났어요. 다시 집중해요" : "집중을 마쳤어요. 잠깐 쉬어요");
    }
  }, [phase, done, settings]);

  useEffect(() => {
    if (endsAt === null) return;
    const id = setTimeout(() => finish(false), Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [endsAt, finish]);

  // 도는 동안 탭 제목에 남은 시간
  useEffect(() => {
    if (!running) return;
    const title = document.title;
    return () => void (document.title = title);
  }, [running]);
  useEffect(() => {
    if (running) document.title = `${display} ${PHASES.find((p) => p.value === phase)!.label}`;
  }, [running, display, phase]);

  const toggle = useCallback(() => {
    if (endsAt !== null) {
      setLeft(Math.max(0, endsAt - Date.now()));
      setEndsAt(null);
    } else {
      const ms = left ?? settings[phase] * 60_000;
      setLeft(ms);
      setEndsAt(Date.now() + ms);
    }
  }, [endsAt, left, settings, phase]);
  useSpaceKey(toggle);

  return (
    <Columns>
      <Section title="타이머">
        <Segmented label="단계" options={PHASES} value={phase} onChange={(p) => (setPhase(p), setEndsAt(null), setLeft(null))} />
        <Display>{display}</Display>
        <ProgressBar value={1 - remaining / duration} label="진행" />
        <div className="flex flex-wrap items-center gap-inline">
          <Button size="sm" className="min-w-16" onClick={toggle}>{running ? "일시정지" : left !== null ? "재개" : "시작"}</Button>
          <Button size="sm" variant="ghost" onClick={() => finish(true)}>건너뛰기</Button>
          <Button size="sm" variant="ghost" disabled={!running && left === null && !done} onClick={() => (setPhase("focus"), setEndsAt(null), setLeft(null), setDone(0))}>초기화</Button>
          <span className="ml-auto text-sm text-muted-foreground">집중 {done}회</span>
        </div>
      </Section>
      <Section title="설정">
        <div className="grid gap-inline">
          {FIELDS.map(([key, label, unit, max]) => (
            <label key={key} className="flex items-center gap-inline text-sm">
              <span className="w-24 shrink-0 text-muted-foreground">{label}</span>
              <IntInput aria-label={label} min={1} max={max} className="w-20" value={settings[key]} onChange={(v) => settingsStore.set({ ...settings, [key]: v })} />
              <span>{unit}</span>
            </label>
          ))}
        </div>
        <Check checked={settings.auto} onChange={(auto) => settingsStore.set({ ...settings, auto })}>다음 단계 자동 시작</Check>
      </Section>
    </Columns>
  );
}
