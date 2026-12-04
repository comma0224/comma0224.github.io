"use client";

import { useEffect, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { dayText, pad2 } from "@/lib/format";
import { useNow } from "@/lib/local-value";

// 표준 시각 — Cloudflare 측정 서버가 응답 머리말에 주는 요청 받은 시각(ms, cf-meta-request-time)
const TIME_URL = "https://speed.cloudflare.com/__down?bytes=0";
const SAMPLES = 6;

/** offset = 표준 시각 - 내 시계, rtt = 가장 짧은 왕복(ms) */
interface Sync { offset: number; rtt: number }

// NTP 처럼 왕복의 가운데를 서버 시각에 맞춘다 — 여러 번 재서 왕복이 가장 짧은 값
async function measure(): Promise<Sync> {
  let best: Sync | null = null;
  for (let i = 0; i < SAMPLES; i++) {
    const t0 = performance.now();
    const res = await fetch(`${TIME_URL}&r=${Math.random()}`, { cache: "no-store" });
    const t1 = performance.now();
    const server = Number(res.headers.get("cf-meta-request-time"));
    if (!server) throw new Error("time");
    const sample = { offset: server - (performance.timeOrigin + (t0 + t1) / 2), rtt: t1 - t0 };
    if (!best || sample.rtt < best.rtt) best = sample;
  }
  return best!;
}

const clockText = (t: number) => {
  const d = new Date(t);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}.${Math.floor(d.getMilliseconds() / 100)}`;
};

export function TimeTool() {
  const [sync, setSync] = useState<Sync | null>(null);
  const [busy, setBusy] = useState(true); // 열면 바로 맞춘다
  const [error, setError] = useState("");
  const now = useNow(50);

  async function resync() {
    setBusy(true);
    setError("");
    try {
      setSync(await measure());
    } catch {
      setError("표준 시각을 받지 못했어요.. 인터넷 연결을 확인해 주세요");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const first = setTimeout(() => void resync());
    return () => clearTimeout(first);
  }, []);

  const std = now !== null && sync ? now + sync.offset : null;
  const off = sync ? sync.offset / 1000 : 0;
  const diff = sync ? (Math.abs(off) < 0.05 ? "거의 같아요" : `${Math.abs(off).toFixed(2)}초 ${off < 0 ? "빨라요" : "느려요"}`) : "-";

  return (
    <Columns>
      <Section title="표준 시각" action={<Button size="sm" variant="outline" disabled={busy} onClick={() => void resync()}>다시 맞추기</Button>}>
        <div className="flex flex-col items-center gap-tight py-section">
          <span className="text-sm text-muted-foreground">{std ? dayText(std) : "…"}</span>
          <span className="font-mono text-4xl font-semibold tabular-nums">{std ? clockText(std) : "--:--:--.-"}</span>
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
      </Section>
      <Section title="내 시계">
        <InfoList items={[["내 시계", now !== null ? clockText(now) : "-"], ["차이", diff], ["정확도", sync ? `±${(sync.rtt / 2000).toFixed(3)}초` : "-"]]} />
        {sync && Math.abs(off) >= 1 && <p className="text-sm text-warning">1초 넘게 틀려요.. 컴퓨터 시간 동기화를 해 주세요</p>}
      </Section>
    </Columns>
  );
}
