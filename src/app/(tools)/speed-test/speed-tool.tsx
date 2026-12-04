"use client";

import { useEffect, useRef, useState } from "react";
import { Section } from "@/components/section";
import { Spinner } from "@/components/status";
import { Button } from "@/components/ui/button";

type Engine = InstanceType<typeof import("@cloudflare/speedtest").default>;

// 재는 차례 — 기본 설정에서 패킷 손실(WebRTC TURN)을 빼고 크기를 키워 가며
const MEASUREMENTS = [
  { type: "latency", numPackets: 1 },
  { type: "download", bytes: 1e5, count: 1, bypassMinDuration: true },
  { type: "latency", numPackets: 20 },
  { type: "download", bytes: 1e5, count: 9 },
  { type: "download", bytes: 1e6, count: 8 },
  { type: "upload", bytes: 1e5, count: 8 },
  { type: "upload", bytes: 1e6, count: 6 },
  { type: "download", bytes: 1e7, count: 6 },
  { type: "upload", bytes: 1e7, count: 4 },
  { type: "download", bytes: 2.5e7, count: 4 },
  { type: "upload", bytes: 2.5e7, count: 4 },
  { type: "download", bytes: 1e8, count: 3 },
  { type: "upload", bytes: 5e7, count: 3 },
] as const;

const PHASES: Record<string, string> = { latency: "응답 시간", download: "다운로드", upload: "업로드" };

interface Summary { download?: number; upload?: number; latency?: number; jitter?: number }

const mbps = (bps?: number) => (bps ? (bps / 1e6).toFixed(bps >= 1e8 ? 0 : 1) : "-");
const ms = (v?: number) => (v === undefined ? "-" : String(Math.round(v)));

export function SpeedTool() {
  const [summary, setSummary] = useState<Summary>({});
  const [phase, setPhase] = useState("");
  const [state, setState] = useState<"idle" | "running" | "done">("idle");
  const [error, setError] = useState("");
  const engine = useRef<Engine | null>(null);

  // 화면을 떠나면 멈춘다
  useEffect(() => () => {
    engine.current?.pause();
    engine.current = null;
  }, []);

  async function start() {
    setError("");
    setSummary({});
    setState("running");
    setPhase("");
    const { default: SpeedTest } = await import("@cloudflare/speedtest");
    const test = new SpeedTest({ autoStart: false, logAimApiUrl: null, measurements: [...MEASUREMENTS] });
    engine.current = test;
    const read = () => {
      const s = test.results.getSummary();
      setSummary({ download: s.download, upload: s.upload, latency: s.latency, jitter: s.jitter });
    };
    test.onPhaseChange = ({ measurement }) => setPhase(PHASES[measurement.type] ?? "");
    test.onResultsChange = read;
    test.onFinish = () => {
      read();
      setState("done");
    };
    test.onError = () => {
      test.pause();
      setState("idle");
      setError("재지 못했어요.. 인터넷 연결을 확인하고 다시 해 주세요");
    };
    test.play();
  }

  function stop() {
    engine.current?.pause();
    engine.current = null;
    setState("idle");
  }

  const tiles: [string, string, string][] = [
    ["다운로드", mbps(summary.download), "Mbps"],
    ["업로드", mbps(summary.upload), "Mbps"],
    ["응답 시간", ms(summary.latency), "ms"],
    ["흔들림", ms(summary.jitter), "ms"],
  ];

  return (
    <Section
      title="측정"
      action={
        <div className="flex items-center gap-inline">
          {state === "running" && <><Spinner size="sm" /><span className="text-xs text-muted-foreground">{phase}</span></>}
          {state === "running"
            ? <Button size="sm" variant="outline" onClick={stop}>멈추기</Button>
            : <Button size="sm" onClick={() => void start()}>{state === "done" ? "다시 재기" : "재기"}</Button>}
        </div>
      }
    >
      <div className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-inline">
        {tiles.map(([label, value, unit]) => (
          <div key={label} className="flex flex-col gap-tight rounded-md border p-group">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="font-mono text-2xl font-semibold tabular-nums">{value}<span className="ml-tight text-xs font-normal text-muted-foreground">{unit}</span></span>
          </div>
        ))}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
    </Section>
  );
}
