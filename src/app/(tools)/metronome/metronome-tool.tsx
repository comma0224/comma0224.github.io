"use client";

import { Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { useSpaceKey } from "@/components/clock";
import { Check } from "@/components/form";
import { IntInput } from "@/components/kit/int-input";
import { Segmented } from "@/components/kit/segmented";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MIN_BPM = 30;
const MAX_BPM = 250;
const BEATS = ["2", "3", "4", "6"].map((n) => ({ value: n, label: `${n}박` }));
// 0.1초 앞의 박을 미리 예약 — setInterval 이 늦어도 박자가 밀리지 않게(오디오 시계로 울림)
const LOOKAHEAD = 0.1;
const clampBpm = (n: number) => Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(n)));

interface Clock { ctx: AudioContext; nextTime: number; beat: number; queue: { time: number; beat: number }[] }

function click(ctx: AudioContext, time: number, strong: boolean) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = strong ? 1500 : 1000;
  gain.gain.setValueAtTime(0.6, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.06);
}

export function MetronomeTool() {
  const [bpm, setBpm] = useState(100);
  const [beats, setBeats] = useState("4");
  const [accent, setAccent] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(-1);
  const clock = useRef<Clock | null>(null);
  const taps = useRef<number[]>([]);

  const schedule = useEffectEvent(() => {
    const c = clock.current;
    if (!c) return;
    while (c.nextTime < c.ctx.currentTime + LOOKAHEAD) {
      const b = c.beat % Number(beats);
      click(c.ctx, c.nextTime, accent && b === 0);
      c.queue.push({ time: c.nextTime, beat: b });
      c.nextTime += 60 / bpm;
      c.beat = b + 1;
    }
  });

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(schedule, 25);
    // 소리 시각이 지난 박을 화면에
    let frame = 0;
    const draw = () => {
      const c = clock.current;
      if (c) {
        let shown = -1;
        while (c.queue.length && c.queue[0].time <= c.ctx.currentTime) shown = c.queue.shift()!.beat;
        if (shown >= 0) setCurrent(shown);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frame);
    };
  }, [playing]);

  const stop = useCallback(() => {
    void clock.current?.ctx.close();
    clock.current = null;
    setPlaying(false);
    setCurrent(-1);
  }, []);
  const toggle = useCallback(() => {
    if (clock.current) return stop();
    const ctx = new AudioContext();
    clock.current = { ctx, nextTime: ctx.currentTime + 0.05, beat: 0, queue: [] };
    setPlaying(true);
  }, [stop]);
  useEffect(() => () => void clock.current?.ctx.close(), []);
  useSpaceKey(toggle);

  // 탭 템포 — 2초 넘게 쉬면 새로, 최근 8번의 평균 간격
  function tap() {
    const now = performance.now();
    const list = taps.current.filter((t) => now - t < 2000).concat(now).slice(-8);
    taps.current = list;
    if (list.length >= 2) setBpm(clampBpm(60_000 / ((list.at(-1)! - list[0]) / (list.length - 1))));
  }

  return (
    <Section title="박자" action={<Button size="sm" variant={playing ? "outline" : "default"} onClick={toggle}>{playing ? "멈추기" : "시작"}</Button>}>
      <div className="mx-auto flex w-full max-w-md flex-col gap-group">
        <div className="flex items-center justify-center gap-inline">
          {Array.from({ length: Number(beats) }, (_, i) => (
            <span key={i} className={cn("size-6 rounded-full border transition-colors", current === i ? (i === 0 && accent ? "border-primary bg-primary" : "border-primary-text bg-primary-soft") : "bg-background")} />
          ))}
        </div>
        <div className="flex items-center justify-center gap-inline">
          <Button size="icon-sm" variant="outline" aria-label="1 느리게" onClick={() => setBpm(clampBpm(bpm - 1))}><Minus /></Button>
          <IntInput aria-label="BPM" min={MIN_BPM} max={MAX_BPM} className="w-20 text-lg" value={bpm} onChange={setBpm} />
          <Button size="icon-sm" variant="outline" aria-label="1 빠르게" onClick={() => setBpm(clampBpm(bpm + 1))}><Plus /></Button>
          <span className="text-sm text-muted-foreground">BPM</span>
        </div>
        <Range aria-label="BPM 조절" min={MIN_BPM} max={MAX_BPM} value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
        <Segmented label="한 마디" options={BEATS} value={beats} onChange={setBeats} />
        <div className="flex flex-wrap items-center justify-between gap-inline">
          <Check checked={accent} onChange={setAccent}>첫 박 강조</Check>
          <Button variant="outline" className="min-w-32" onClick={tap}>탭</Button>
        </div>
      </div>
    </Section>
  );
}
