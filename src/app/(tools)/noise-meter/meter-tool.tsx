"use client";

import { useEffect, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { SimpleTable } from "@/components/kit/simple-table";
import { StatTiles } from "@/components/kit/stat-tiles";
import { ProgressBar } from "@/components/progress";
import { Range } from "@/components/range";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { localValue } from "@/lib/local-value";
import { mediaError, stopStream, useStreamOnReturn } from "@/lib/media";

const HISTORY_SECONDS = 60;
// 마이크 디지털 크기(dBFS) + 보정값 ≈ 소리 크기(dB). 휴대폰·노트북 마이크는 대개 90~100
const calibrationStore = localValue("noise-meter:calibration", 94, (v) => (typeof v === "number" && v >= 60 && v <= 130 ? v : undefined));
const LEVELS: [number, string, string][] = [
  [30, "아주 조용함", "속삭임, 조용한 침실"], [40, "조용함", "도서관, 조용한 주택가 낮"], [50, "보통", "조용한 사무실"],
  [60, "조금 시끄러움", "보통 대화, 세탁기"], [70, "시끄러움", "전화 벨소리, 시끄러운 사무실"], [80, "매우 시끄러움", "지하철 안, 진공청소기"],
  [90, "귀에 부담", "공사장, 오토바이 (오래 들으면 청력 손상)"], [100, "위험", "콘서트장, 기차 지나갈 때"],
];
const levelIndex = (db: number) => Math.max(0, LEVELS.findLastIndex(([min]) => db >= min));

export function MeterTool() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");
  const calibration = calibrationStore.use();
  const [now, setNow] = useState<number | null>(null); // dBFS
  const [stats, setStats] = useState({ sum: 0, count: 0, max: -Infinity });
  const [history, setHistory] = useState<number[]>([]); // 1초 평균 dBFS
  const streamRef = useRef<MediaStream | null>(null);
  useStreamOnReturn(streamRef, setStream);

  useEffect(() => {
    if (!stream) return;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    let energy = 0;
    let frames = 0;
    // 0.1초마다 크기, 1초마다 그래프 한 칸
    const sample = setInterval(() => {
      analyser.getFloatTimeDomainData(data);
      const ms = data.reduce((s, v) => s + v * v, 0) / data.length;
      energy += ms;
      frames++;
      const db = 10 * Math.log10(ms || 1e-10);
      setNow(db);
      setStats((s) => ({ sum: s.sum + db, count: s.count + 1, max: Math.max(s.max, db) }));
    }, 100);
    const second = setInterval(() => {
      const db = 10 * Math.log10(energy / Math.max(1, frames) || 1e-10);
      energy = 0;
      frames = 0;
      setHistory((h) => [...h, db].slice(-HISTORY_SECONDS));
    }, 1000);
    return () => {
      clearInterval(sample);
      clearInterval(second);
      void ctx.close();
    };
  }, [stream]);

  async function start() {
    setError("");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      streamRef.current = s;
      setStream(s);
      setStats({ sum: 0, count: 0, max: -Infinity });
      setHistory([]);
    } catch (e) {
      setError(mediaError(e, "마이크"));
    }
  }
  function stop() {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
    setNow(null);
  }

  const toDb = (dbfs: number) => Math.max(0, dbfs + calibration);
  const current = now === null ? null : toDb(now);
  const show = (db: number | null) => (db === null ? "-" : String(Math.round(db)));
  const points = history.map((dbfs, i) => `${(i / (HISTORY_SECONDS - 1)) * 300},${(100 - (Math.min(120, toDb(dbfs)) / 120) * 100).toFixed(2)}`).join(" ");
  const level = current === null ? -1 : levelIndex(current);

  return (
    <Columns>
      <Section title="측정" action={stream ? <Button size="sm" variant="outline" onClick={stop}>멈추기</Button> : <Button size="sm" onClick={start}>측정 시작</Button>}>
        <StatTiles items={[["지금 (dB)", show(current)], ["평균 (dB)", show(stats.count ? toDb(stats.sum / stats.count) : null)], ["최고 (dB)", show(stats.count ? toDb(stats.max) : null)]]} />
        {current !== null && (
          <div className="flex flex-col gap-tight">
            <span className="text-sm">{LEVELS[level][1]} <span className="text-xs text-muted-foreground">· {LEVELS[level][2]}</span></span>
            <ProgressBar value={current / 120} label="소리 크기" />
          </div>
        )}
        <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="h-24 w-full rounded-md border" role="img" aria-label="최근 1분 소리 크기">
          {points && <polyline points={points} fill="none" stroke="var(--color-primary)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        </svg>
        <label className="flex flex-col gap-tight text-sm">
          <span className="font-medium">보정 +{calibration}</span>
          <Range min={60} max={130} value={calibration} onChange={(e) => calibrationStore.set(Number(e.target.value))} />
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
      </Section>
      <Section title="소리 크기 기준">
        <SimpleTable head={["dB", "정도", "예"]} rows={LEVELS.map(([db, label, ex]) => [`${db}+`, label, <span key="e" className="text-muted-foreground">{ex}</span>])} tone={(i) => (i === level ? "primary" : undefined)} />
      </Section>
    </Columns>
  );
}
