"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { Check } from "@/components/form";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { shuffle } from "@/lib/random";
import { advance, type BallInfo, type Camera, type Colors, createSim, disposeSim, draw, focusBall, H, isClimax, type Sim, standing, startPositions, W } from "./engine";

type Win = "first" | "last";
type Phase = "ready" | "running" | "done";
interface Entry { name: string; count: number }

const MAX_PER_NAME = 10;
const MAX_BALLS = 100;
const LIVE_ROWS = 10; // 진행 중 순위는 앞에서 이만큼만
const BASE_ZOOM = 1.6; // 판 폭의 1/1.6 만 보이게 확대해서 따라감
const CLIMAX_ZOOM = 2.6;
const CLIMAX_SPEED = 0.3; // 결승 직전 느린 화면
const WINS = [{ value: "first", label: "먼저 도착 승리" }, { value: "last", label: "마지막 도착 승리" }] as const;
// 공 색 — 토큰 색(캔버스는 CSS 변수를 못 써서 값을 읽어 둔다). 노란 공만 검은 글자
const PALETTE = ["primary", "danger", "chart-2", "info", "warning", "chart-1", "chart-3", "chart-4", "chart-5", "tint"];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 한 줄에 한 명, '이름*2' 는 공 두 개 */
function parse(text: string): Entry[] {
  return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line) => {
    const m = /^(.+?)\s*\*\s*(\d+)$/.exec(line);
    return m ? { name: m[1].trim(), count: Math.min(MAX_PER_NAME, Math.max(1, Number(m[2]))) } : { name: line, count: 1 };
  });
}

function readColors() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
  const board: Colors = {
    board: v("background"), wall: v("muted-foreground"), bar: v("muted-foreground"), spin: v("foreground"),
    bumper: v("primary-soft"), bumperHit: v("primary"), hole: v("foreground"), label: v("border"), text: v("foreground"), accent: v("primary"),
  };
  return { board, balls: PALETTE.map((p): [string, string] => [v(p), p === "warning" ? "#111827" : "#ffffff"]) };
}

export function PinballTool() {
  const [text, setText] = useState("");
  const [win, setWin] = useState<Win>("first");
  const [speed, setSpeed] = useState(1);
  const [skills, setSkills] = useState(true);
  const [phase, setPhase] = useState<Phase>("ready");
  const [order, setOrder] = useState<BallInfo[]>([]);
  const [arrivals, setArrivals] = useState<BallInfo[]>([]);
  const [live, setLive] = useState<BallInfo[]>([]);
  const [climax, setClimax] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [colors, setColors] = useState<ReturnType<typeof readColors> | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<Sim | null>(null);
  const camRef = useRef<Camera>({ x: 0, y: 0, zoom: BASE_ZOOM });
  const arrivedCount = useRef(0);
  const lastRank = useRef(0);

  const entries = parse(text);
  const total = entries.reduce((s, e) => s + e.count, 0);
  const running = phase === "running";

  // 색은 그린 뒤 한 번 읽고, 캔버스 크기는 상자 크기 × 화면 배율
  useEffect(() => {
    const id = setTimeout(() => setColors(readColors()));
    const box = boxRef.current!;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(box);
    return () => {
      clearTimeout(id);
      ro.disconnect();
    };
  }, []);

  // 역전 알림은 2초 뒤 지움
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 2000);
    return () => clearTimeout(id);
  }, [notice]);

  const balls = (list: Entry[]) => list.flatMap((e, i) => Array.from({ length: e.count }, () => ({ name: e.name, color: colors?.balls[i % PALETTE.length][0] ?? "" })));
  // 시작 전 미리보기 — 입력이 바뀌면 원래 순서로
  const preview = order.length ? order : startPositions(balls(entries).slice(0, MAX_BALLS));

  // 카메라 — 따라갈 공으로 부드럽게, 결승 직전엔 더 확대
  function frame(sim: Sim | null, climaxNow = false) {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !colors || !size.w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(size.w * dpr)) canvas.width = Math.round(size.w * dpr);
    if (canvas.height !== Math.round(size.h * dpr)) canvas.height = Math.round(size.h * dpr);
    const cam = camRef.current;
    const target = sim ? focusBall(sim, win === "last") : null;
    cam.zoom += ((climaxNow ? CLIMAX_ZOOM : BASE_ZOOM) - cam.zoom) * 0.06;
    const scale = (canvas.width * cam.zoom) / W;
    const viewW = W / cam.zoom;
    const viewH = canvas.height / scale;
    if (target) {
      cam.x += (clamp(target.x - viewW / 2, 0, W - viewW) - cam.x) * 0.12;
      cam.y += (clamp(target.y - viewH / 2, 0, Math.max(0, H - viewH)) - cam.y) * 0.12;
    } else if (!sim) {
      cam.x = (W - viewW) / 2;
      cam.y = 0;
    }
    const textOf = (color: string) => colors.balls.find(([c]) => c === color)?.[1] ?? "#ffffff";
    draw(ctx, colors.board, cam, sim, preview, textOf, target?.name);
  }

  // 시작 전·끝난 뒤 그림
  useEffect(() => {
    if (!running) frame(simRef.current);
  });

  // 한 화면 — 물리 계산, 도착·역전 처리, 순위(0.3초마다)·그림
  const tick = useEffectEvent((sim: Sim, dt: number, t: number) => {
    const climaxNow = isClimax(sim, win === "last", arrivedCount.current);
    const res = advance(sim, dt * speed * (climaxNow ? CLIMAX_SPEED : 1));
    if (res.arrived.length) {
      arrivedCount.current += res.arrived.length;
      setArrivals((list) => [...list, ...res.arrived]);
    }
    if (res.warped.length) setNotice(`${res.warped.join(", ")} 역전 구멍! 핀 숲으로 돌아가요`);
    setClimax(climaxNow);
    if (t - lastRank.current > 300 || !sim.balls.length) {
      lastRank.current = t;
      setLive(standing(sim, win === "last"));
    }
    frame(sim, climaxNow);
    if (!sim.balls.length) {
      setClimax(false);
      setPhase("done");
    }
  });

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const sim = simRef.current;
      if (!sim) return;
      tick(sim, t - last, t);
      last = t;
      if (sim.balls.length) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  // 화면을 떠나면 물리 세계를 치운다
  useEffect(() => () => {
    if (simRef.current) disposeSim(simRef.current);
  }, []);

  const mixed = () => startPositions(shuffle(balls(entries).slice(0, MAX_BALLS)));

  function start() {
    // 자리 섞기로 본 자리 그대로 출발 (안 섞었으면 여기서 섞음)
    const list = phase === "ready" && order.length ? order : mixed();
    if (simRef.current) disposeSim(simRef.current);
    simRef.current = createSim(list, skills);
    camRef.current = { x: 0, y: 0, zoom: BASE_ZOOM };
    arrivedCount.current = 0;
    setOrder(list);
    setArrivals([]);
    setLive(list);
    setNotice(null);
    setPhase("running");
  }

  function reset() {
    if (simRef.current) disposeSim(simRef.current);
    simRef.current = null;
    camRef.current = { x: 0, y: 0, zoom: BASE_ZOOM };
    setOrder([]);
    setArrivals([]);
    setLive([]);
    setClimax(false);
    setNotice(null);
    setPhase("ready");
  }

  // 순위 — 사람마다 한 번 (마지막 도착 모드는 늦게 온 순)
  const ranking: BallInfo[] = [];
  for (const b of win === "last" ? [...arrivals].reverse() : arrivals) if (!ranking.some((r) => r.name === b.name)) ranking.push(b);
  const resultText = phase === "done" ? ranking.map((r, i) => `${i + 1}. ${r.name}`).join("\n") : "";
  // 진행 중 순위 — 먼저 도착: 도착한 공 → 아래 있는 공 / 마지막 도착: 위에 있는 공 → 늦게 도착한 공
  const now = win === "first" ? [...arrivals, ...live] : [...live, ...[...arrivals].reverse()];
  const rows = phase === "done" ? ranking : running ? now.slice(0, LIVE_ROWS) : [];

  return (
    <Columns>
      <Section title="참가자">
        <Segmented label="승리" options={WINS} value={win} onChange={(v) => !running && setWin(v)} />
        <Textarea
          aria-label="참가자"
          rows={6}
          disabled={running}
          value={text}
          placeholder={"한 줄에 한 명\n김콤마\n이도구*2"}
          onChange={(e) => {
            setText(e.target.value);
            setOrder([]);
            if (phase === "done") reset();
          }}
        />
        <div className="flex flex-wrap items-center gap-inline text-sm">
          <Button size="sm" disabled={total < 2 || running} onClick={start}>{running ? "진행 중" : "시작"}</Button>
          <Button size="sm" variant="outline" disabled={total < 2 || running} onClick={() => setOrder(mixed())}>자리 섞기</Button>
          <Button size="sm" variant="outline" className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" aria-pressed={speed === 2} onClick={() => setSpeed(speed === 2 ? 1 : 2)}>2배속</Button>
          {!running && <Check checked={skills} onChange={setSkills}>스킬</Check>}
          {phase === "done" && <Button size="sm" variant="ghost" onClick={reset}>처음으로</Button>}
          <span className="ml-auto text-muted-foreground">{entries.length}명 · 공 {Math.min(total, MAX_BALLS)}개</span>
        </div>
        {total > MAX_BALLS && <Notice>공은 {MAX_BALLS}개까지만 넣을 수 있어요.. 앞에서부터 {MAX_BALLS}개만 써요</Notice>}

        {rows.length > 0 && (
          <div className="flex flex-col gap-inline">
            <div className="flex items-center gap-inline">
              <h3 className="text-sm font-medium">{phase === "done" ? "결과" : "지금 순위"}</h3>
              {phase === "done" && <span className="ml-auto"><CopyButton text={resultText} /></span>}
            </div>
            <ol className="flex flex-col gap-tight">
              {rows.map((b, i) => (
                <li key={i} className="flex items-center gap-inline rounded-md border px-inline py-tight text-sm">
                  <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="size-3 shrink-0 rounded-full" style={{ background: b.color }} />
                  <span>{b.name}</span>
                  {running && i < arrivals.length && win === "first" && <span className="ml-auto text-xs text-muted-foreground">도착</span>}
                </li>
              ))}
              {running && now.length > LIVE_ROWS && <li className="text-xs text-muted-foreground">외 {now.length - LIVE_ROWS}개</li>}
            </ol>
          </div>
        )}
      </Section>

      <Section title="핀볼 판">
        <div ref={boxRef} className="relative mx-auto h-[min(70vh,640px)] w-full max-w-xl overflow-hidden rounded-md border">
          <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-label="핀볼 판" role="img" />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-start gap-tight p-inline" aria-live="polite">
            {climax && <span className="rounded-md bg-primary px-inline py-tight text-xs font-semibold text-primary-foreground">결승선 앞! 천천히 보여 줘요</span>}
            {notice && <span className="rounded-md border bg-background px-inline py-tight text-xs font-medium">{notice}</span>}
          </div>
          {phase === "done" && ranking[0] && (
            <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center px-group">
              <div className="flex flex-col items-center gap-tight rounded-md border bg-background px-section py-group text-center">
                <span className="text-xs text-muted-foreground">{win === "first" ? "가장 먼저 도착" : "가장 마지막에 도착"}</span>
                <span className="text-2xl font-bold break-all">{ranking[0].name}</span>
              </div>
            </div>
          )}
        </div>
      </Section>
    </Columns>
  );
}
