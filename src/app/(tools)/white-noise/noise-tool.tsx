"use client";

import { useEffect, useRef, useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { pad2 } from "@/lib/format";
import { useNow } from "@/lib/local-value";
import { makeBuffer, type Noise } from "./noise";

const NOISES: { value: Noise; label: string; sub: string }[] = [
  { value: "white", label: "백색소음", sub: "쏴아 하는 TV 잡음" },
  { value: "pink", label: "핑크 노이즈", sub: "빗소리·바람 소리" },
  { value: "brown", label: "브라운 노이즈", sub: "먼 파도·폭포" },
];
const TIMERS = [0, 15, 30, 60, 90, 120].map((m) => ({ value: String(m), label: m ? `${m}분 뒤 끄기` : "끄지 않음" }));

export function NoiseTool() {
  const [noise, setNoise] = useState<Noise>("pink");
  const [volume, setVolume] = useState(50);
  const [timer, setTimer] = useState("0");
  const [playing, setPlaying] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const now = useNow(endAt === null ? null : 1000);
  const audio = useRef<{ ctx: AudioContext; gain: GainNode; source: AudioBufferSourceNode } | null>(null);

  function stop() {
    void audio.current?.ctx.close();
    audio.current = null;
    setPlaying(false);
    setEndAt(null);
  }
  function start(kind: Noise) {
    const ctx = audio.current?.ctx ?? new AudioContext();
    const gain = audio.current?.gain ?? ctx.createGain();
    audio.current?.source.stop();
    gain.gain.value = (volume / 100) ** 2;
    gain.connect(ctx.destination);
    const source = ctx.createBufferSource();
    source.buffer = makeBuffer(ctx, kind);
    source.loop = true;
    source.connect(gain);
    source.start();
    audio.current = { ctx, gain, source };
    setPlaying(true);
  }
  useEffect(() => () => void audio.current?.ctx.close(), []);
  useEffect(() => {
    if (endAt === null) return;
    const id = setTimeout(stop, Math.max(0, endAt - Date.now()));
    return () => clearTimeout(id);
  }, [endAt]);
  const left = endAt !== null && now !== null ? Math.max(0, Math.ceil((endAt - now) / 1000)) : null;

  return (
    <Section title="소리" action={
      <Button size="sm" variant={playing ? "outline" : "default"} onClick={() => {
        if (playing) return stop();
        start(noise);
        if (Number(timer)) setEndAt(Date.now() + Number(timer) * 60_000);
      }}>{playing ? "멈추기" : "재생"}</Button>
    }>
      <div className="@container">
        <div className="grid gap-inline @lg:grid-cols-3">
          {NOISES.map((n) => (
            <button key={n.value} type="button" aria-pressed={noise === n.value} onClick={() => (setNoise(n.value), playing && start(n.value))}
              className="flex flex-col gap-tight rounded-md border px-group py-inline text-left hover:bg-muted aria-pressed:border-primary-text aria-pressed:bg-primary-soft">
              <span className="text-sm font-semibold">{n.label}</span>
              <span className="text-xs text-muted-foreground">{n.sub}</span>
            </button>
          ))}
        </div>
      </div>
      <label className="flex max-w-md items-center gap-inline text-sm">
        <span className="w-12 shrink-0 text-muted-foreground">크기</span>
        <Range min={0} max={100} value={volume} className="min-w-0 flex-1" onChange={(e) => {
          const v = Number(e.target.value);
          setVolume(v);
          if (audio.current) audio.current.gain.gain.value = (v / 100) ** 2;
        }} />
        <span className="w-10 text-right font-mono tabular-nums">{volume}</span>
      </label>
      <div className="flex flex-wrap items-center gap-inline text-sm">
        <Pick aria-label="끄기 타이머" className="w-40" options={TIMERS} value={timer} onChange={(m) => {
          setTimer(m);
          if (playing) setEndAt(Number(m) ? Date.now() + Number(m) * 60_000 : null);
        }} />
        {left !== null && <span className="font-mono text-muted-foreground tabular-nums">{Math.floor(left / 60)}:{pad2(left % 60)} 남음</span>}
      </div>
    </Section>
  );
}
