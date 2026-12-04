"use client";

import { type KeyboardEvent, type PointerEvent, useRef } from "react";
import type { Crop } from "./convert";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Point = { x: number; y: number };
type Drag = { mode: "move"; offset: Point; start: Crop } | { mode: "resize"; anchor: Point; start: Crop };


const HANDLES = [
  { key: "nw", className: "left-0 top-0 cursor-nwse-resize" },
  { key: "ne", className: "left-full top-0 cursor-nesw-resize" },
  { key: "sw", className: "left-0 top-full cursor-nesw-resize" },
  { key: "se", className: "left-full top-full cursor-nwse-resize" },
];

// 자르기 영역 — 이미지 위에서 끌어 새로 그리기·옮기기·모서리로 크기 조절. 방향키로도 옮김
export function CropBox({
  src, size, crop, ratio, onChange,
}: {
  src: string;
  size: { width: number; height: number };
  crop: Crop;
  /** 가로 / 세로 (픽셀 기준), null 이면 자유 */
  ratio: number | null;
  onChange: (crop: Crop) => void;
}) {
  const drag = useRef<Drag | null>(null);

  const pointOf = (e: PointerEvent<HTMLElement>): Point => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) };
  };

  // 고정점(anchor)에서 포인터까지 — 비율이 있으면 맞추고 이미지 밖으로 나가지 않게 줄임
  const fromAnchor = (a: Point, p: Point): Crop => {
    let w = Math.abs(p.x - a.x);
    let h = Math.abs(p.y - a.y);
    if (ratio) {
      let wpx = w * size.width;
      let hpx = h * size.height;
      if (wpx / hpx > ratio) hpx = wpx / ratio;
      else wpx = hpx * ratio;
      const availW = (p.x < a.x ? a.x : 1 - a.x) * size.width;
      const availH = (p.y < a.y ? a.y : 1 - a.y) * size.height;
      const scale = wpx > 0 && hpx > 0 ? Math.min(1, availW / wpx, availH / hpx) : 1;
      w = (wpx * scale) / size.width;
      h = (hpx * scale) / size.height;
    }
    return { x: p.x < a.x ? a.x - w : a.x, y: p.y < a.y ? a.y - h : a.y, w, h };
  };

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pointOf(e);
    const handle = (e.target as HTMLElement).dataset.handle;
    if (handle) {
      const anchor = { x: handle.endsWith("w") ? crop.x + crop.w : crop.x, y: handle.startsWith("n") ? crop.y + crop.h : crop.y };
      drag.current = { mode: "resize", anchor, start: crop };
    } else if (p.x >= crop.x && p.x <= crop.x + crop.w && p.y >= crop.y && p.y <= crop.y + crop.h) {
      drag.current = { mode: "move", offset: { x: p.x - crop.x, y: p.y - crop.y }, start: crop };
    } else {
      drag.current = { mode: "resize", anchor: p, start: crop };
      onChange({ ...p, w: 0, h: 0 });
    }
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const p = pointOf(e);
    if (d.mode === "move") onChange({ ...crop, x: clamp(p.x - d.offset.x, 0, 1 - crop.w), y: clamp(p.y - d.offset.y, 0, 1 - crop.h) });
    else onChange(fromAnchor(d.anchor, p));
  }

  // 너무 작게(4px 미만) 그렸으면 그리기 전으로
  function onPointerUp() {
    const d = drag.current;
    drag.current = null;
    if (d && (crop.w * size.width < 4 || crop.h * size.height < 4)) onChange(d.start);
  }

  function onKeyDown(e: KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 0.01;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!move) return;
    e.preventDefault();
    onChange({ ...crop, x: clamp(crop.x + move[0], 0, 1 - crop.w), y: clamp(crop.y + move[1], 0, 1 - crop.h) });
  }

  const pct = (v: number) => `${v * 100}%`;

  return (
    <div
      className="relative inline-block touch-none select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 고른 파일 */}
      <img src={src} alt="원본" draggable={false} className="block max-h-72 max-w-full" />
      <div className="absolute inset-x-0 top-0 bg-black/50" style={{ height: pct(crop.y) }} />
      <div className="absolute inset-x-0 bottom-0 bg-black/50" style={{ top: pct(crop.y + crop.h) }} />
      <div className="absolute left-0 bg-black/50" style={{ top: pct(crop.y), height: pct(crop.h), width: pct(crop.x) }} />
      <div className="absolute right-0 bg-black/50" style={{ top: pct(crop.y), height: pct(crop.h), left: pct(crop.x + crop.w) }} />
      <div
        role="group"
        tabIndex={0}
        aria-label="자르기 영역 — 방향키로 옮겨요"
        className="absolute cursor-move border-2 border-white outline-1 outline-black/50 focus-visible:outline-2 focus-visible:outline-primary-text"
        style={{ left: pct(crop.x), top: pct(crop.y), width: pct(crop.w), height: pct(crop.h) }}
        onKeyDown={onKeyDown}
      >
        {HANDLES.map((h) => (
          <span key={h.key} data-handle={h.key} className={`absolute h-3 w-3 -translate-x-1/2 rounded-sm -translate-y-1/2 border border-black/50 bg-white ${h.className}`} />
        ))}
      </div>
    </div>
  );
}
