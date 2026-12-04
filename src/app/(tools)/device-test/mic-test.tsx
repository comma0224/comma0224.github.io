"use client";

import { useEffect, useRef, useState } from "react";
import { InfoList } from "@/components/kit/info-list";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";
import { listDevices, mediaError, stopStream, useStreamOnReturn } from "@/lib/media";
import { cn } from "@/lib/utils";
import { DevicePick } from "./device-pick";

// 소리 크기(dBFS) → 막대 비율. -60dB 아래는 0
const ratio = (db: number) => Math.min(1, Math.max(0, (db + 60) / 60));

export function MicTest() {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState("");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState("");
  const [level, setLevel] = useState({ db: -Infinity, peak: -Infinity });
  const streamRef = useRef<MediaStream | null>(null);
  useStreamOnReturn(streamRef, setStream);

  useEffect(() => {
    if (!stream) return;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Float32Array(analyser.fftSize);
    let raf = 0;
    let peak = -Infinity;
    let peakAt = 0;
    const tick = (t: number) => {
      analyser.getFloatTimeDomainData(data);
      const rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
      const db = 20 * Math.log10(rms || 1e-8);
      // 가장 큰 값은 1.5초 붙잡아 둔다
      if (db > peak || t - peakAt > 1500) {
        peak = db;
        peakAt = t;
      }
      setLevel({ db, peak });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      void ctx.close();
    };
  }, [stream]);

  async function start(id = deviceId) {
    setError("");
    stopStream(streamRef.current);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: id ? { deviceId: { exact: id } } : true });
      streamRef.current = s;
      setStream(s);
      setDevices(await listDevices("audioinput"));
      setDeviceId(s.getAudioTracks()[0]?.getSettings().deviceId ?? id);
    } catch (e) {
      setError(mediaError(e, "마이크"));
      setStream(null);
    }
  }

  function stop() {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  }

  const settings = stream?.getAudioTracks()[0]?.getSettings();
  const loud = level.db > -6;

  return (
    <>
      <div className="flex flex-wrap items-center gap-inline">
        {stream ? <Button size="sm" variant="outline" onClick={stop}>끄기</Button> : <Button size="sm" onClick={() => void start()}>마이크 켜기</Button>}
        <DevicePick what="마이크" devices={devices} value={deviceId} onChange={(id) => { setDeviceId(id); void start(id); }} />
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {stream && (
        <>
          <div className="flex flex-col gap-tight">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-muted-foreground">소리 크기</span>
              <span className="font-mono tabular-nums">{Number.isFinite(level.db) ? `${level.db.toFixed(1)} dB` : "-∞ dB"}</span>
            </div>
            <div className="relative h-4 overflow-hidden rounded-md bg-muted" role="meter" aria-label="소리 크기" aria-valuemin={-60} aria-valuemax={0} aria-valuenow={Math.round(Math.max(-60, level.db))}>
              <div className={cn("h-full", loud ? "bg-warning" : "bg-primary")} style={{ width: `${ratio(level.db) * 100}%` }} />
              <div className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${ratio(level.peak) * 100}%` }} />
            </div>
            {loud && <p className="text-xs text-warning">소리가 너무 커요..</p>}
          </div>
          <InfoList
            items={[
              ["장치", stream.getAudioTracks()[0]?.label || "-"],
              ["샘플레이트", settings?.sampleRate ? `${num(settings.sampleRate)}Hz` : "-"],
              ["채널", settings?.channelCount ? `${settings.channelCount}개` : "-"],
              ["울림·잡음 제거", `${settings?.echoCancellation ? "켜짐" : "꺼짐"} · ${settings?.noiseSuppression ? "켜짐" : "꺼짐"}`],
            ]}
          />
        </>
      )}
    </>
  );
}
