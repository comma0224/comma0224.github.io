"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { InfoList } from "@/components/kit/info-list";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";

function read() {
  const mq = (q: string) => window.matchMedia(q).matches;
  return {
    screen: [screen.width, screen.height] as const,
    avail: [screen.availWidth, screen.availHeight] as const,
    inner: [window.innerWidth, window.innerHeight] as const,
    dpr: window.devicePixelRatio || 1,
    depth: screen.colorDepth,
    gamut: mq("(color-gamut: rec2020)") ? "Rec.2020" : mq("(color-gamut: p3)") ? "Display P3" : "sRGB",
    hdr: mq("(dynamic-range: high)"),
    portrait: screen.orientation?.type.startsWith("portrait") ?? false,
    touch: navigator.maxTouchPoints,
  };
}

// 화면 그리기 간격으로 주사율 재기 — 1초 동안 간격의 가운데 값
function measureHz() {
  return new Promise<number>((resolve) => {
    const gaps: number[] = [];
    let last = 0;
    const start = performance.now();
    const tick = (t: number) => {
      if (last) gaps.push(t - last);
      last = t;
      if (t - start < 1000) requestAnimationFrame(tick);
      else {
        gaps.sort((a, b) => a - b);
        resolve(Math.round(1000 / gaps[Math.floor(gaps.length / 2)]));
      }
    };
    requestAnimationFrame(tick);
  });
}

const size = ([w, h]: readonly [number, number]) => `${num(w)} × ${num(h)}`;

// 불량화소는 순수한 빨강·초록·파랑·검정·흰색에서 잘 보여서 색 토큰 대신 고정값
const COLORS = ["#000000", "#ffffff", "#ff0000", "#00ff00", "#0000ff", "#808080"];

/** 화면 전체를 한 색으로 — 누르거나 → 키로 다음 색, Esc 로 끝 */
function PixelTest() {
  const [index, setIndex] = useState<number | null>(null);
  const stop = () => {
    setIndex(null);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  const next = (step: number) => setIndex((i) => (i === null ? i : (i + step + COLORS.length) % COLORS.length));
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (index === null) return;
    if (e.key === "Escape") stop();
    else if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      next(1);
    } else if (e.key === "ArrowLeft") next(-1);
  });
  const onFullscreen = useEffectEvent(() => {
    if (!document.fullscreenElement) setIndex(null);
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    const fs = () => onFullscreen();
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fs);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => { setIndex(0); document.documentElement.requestFullscreen?.().catch(() => {}); }}>불량화소 검사</Button>
      {index !== null && (
        <div
          role="dialog"
          aria-label={`불량화소 검사 ${index + 1}/${COLORS.length}`}
          className="fixed inset-0 z-50 cursor-none"
          style={{ background: COLORS[index] }}
          onClick={() => (index === COLORS.length - 1 ? stop() : next(1))}
        />
      )}
    </>
  );
}

export function ScreenInfo() {
  const [info, setInfo] = useState<ReturnType<typeof read> | null>(null);
  const [hz, setHz] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setInfo(read());
    const id = setTimeout(update);
    void measureHz().then(setHz);
    window.addEventListener("resize", update);
    return () => {
      clearTimeout(id);
      window.removeEventListener("resize", update);
    };
  }, []);

  if (!info) return null;
  return (
    <>
      <InfoList
        items={[
          ["해상도", `${size(info.screen)} · 배율 ${Math.round(info.dpr * 100)}%`],
          ["실제 픽셀", size([Math.round(info.screen[0] * info.dpr), Math.round(info.screen[1] * info.dpr)])],
          ["브라우저 창", size(info.inner)],
          ["작업 영역", size(info.avail)],
          ["주사율", hz === null ? "…" : `약 ${hz}Hz`],
          ["색 깊이", `${info.depth}비트`],
          ["색 영역", `${info.gamut}${info.hdr ? " · HDR" : ""}`],
          ["방향", info.portrait ? "세로" : "가로"],
          ["터치", info.touch ? `${info.touch}점` : "없음"],
        ]}
      />
      <div className="flex flex-wrap gap-inline">
        <Button size="sm" variant="outline" disabled={hz === null} onClick={() => { setHz(null); void measureHz().then(setHz); }}>주사율 다시 재기</Button>
        <PixelTest />
      </div>
    </>
  );
}
