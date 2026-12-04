"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { pad2 } from "@/lib/format";

// 스톱워치·타이머가 같이 쓰는 시계 부품

/** 00:00:00(.00) — 스톱워치는 1/100초까지 */
export function clock(ms: number, centi = false) {
  const s = Math.floor(ms / 1000);
  const hms = `${pad2(Math.floor(s / 3600))}:${pad2(Math.floor(s / 60) % 60)}:${pad2(s % 60)}`;
  return centi ? `${hms}.${pad2(Math.floor(ms / 10) % 100)}` : hms;
}

/** 돌고 있을 때만 화면을 그릴 때마다(프레임마다) 지금 시각(멈추면 갱신도 멈춤) — 1초마다인 lib 의 useNow 와 달리 1/100초 자리를 그린다 */
export function useFrameNow(running: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      setNow(Date.now());
      frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [running]);
  return now;
}

/** Space 로 시작·일시정지 — 입력칸·버튼에 있을 땐 그쪽 동작 그대로 */
export function useSpaceKey(toggle: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, button, a, [contenteditable], [role=tab]")) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);
}

/** AI 가 연 주소(?start·?timer=초)를 한 번만 읽고 주소에서 뺀다(새로 고쳐도 다시 시작하지 않게). run 이 false 면 주소를 그대로 둔다 */
export function useAskedOnce(run: (q: URLSearchParams) => boolean) {
  const asked = useRef(false);
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    if (run(new URLSearchParams(window.location.search))) window.history.replaceState(null, "", window.location.pathname);
  }, [run]);
}

/** PC 는 왼쪽(시간·버튼)·오른쪽(설정·랩) 두 칸, 휴대폰은 위아래 */
export function Columns({ children }: { children: ReactNode }) {
  return <div className="grid gap-section md:grid-cols-2 md:items-start">{children}</div>;
}

export function Display({ children }: { children: ReactNode }) {
  return <output className="flex min-h-28 items-center justify-center rounded-md border font-mono text-4xl font-semibold tabular-nums">{children}</output>;
}
