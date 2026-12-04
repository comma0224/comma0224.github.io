"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHECKER } from "@/lib/image";
import { cn } from "@/lib/utils";

// 캔버스 보기 — 그린 결과(미리보기 캔버스)를 확대·축소(휠·핀치)·이동(끌기, 도구가 없을 때)해서 보여 준다.
// 위에 겹치는 조작(자르기 상자·선택 영역·글자 위치 등)은 overlay 로 — 이미지 픽셀 좌표계의 SVG 라 확대해도 같이 따라간다

interface View {
  zoom: number;
  x: number; // 이미지 왼쪽 위의 화면 위치(px, 상자 기준)
  y: number;
}

export interface ImagePoint {
  x: number;
  y: number;
}

export interface Drag {
  start: ImagePoint;
  current: ImagePoint;
  /** 포인터를 누른 곳의 data-handle (자르기 모서리 등) */
  handle?: string;
  shift: boolean;
}

interface Props {
  image: OffscreenCanvas | null;
  /** 실제 결과 크기 (미리보기는 더 작을 수 있다) */
  width: number;
  height: number;
  /** 도구가 포인터를 쓰면 true — 끌기가 이동이 아니라 도구 동작 */
  captures: boolean;
  onDrag?: (drag: Drag, phase: "start" | "move" | "end") => void;
  /** 누르기만(끌지 않음) — 색 고르기 등 */
  onTap?: (p: ImagePoint) => void;
  overlay?: (view: View) => ReactNode;
  cursor?: string;
  className?: string;
  /** 화면에 맞추기 요청 — 값이 바뀔 때마다 */
  fitKey?: string;
  onZoom?: (zoom: number) => void;
}

const MIN_ZOOM = 0.05;
const MAX_ZOOM = 16;

export function Viewport({ image, width, height, captures, onDrag, onTap, overlay, cursor, className, fitKey, onZoom }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ kind: "pan"; last: { x: number; y: number } } | { kind: "pinch"; dist: number; zoom: number } | { kind: "drag"; drag: Drag } | null>(null);

  // 미리보기를 캔버스에 (미리보기가 작아도 CSS 크기는 실제 크기)
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el || !image) return;
    el.width = image.width;
    el.height = image.height;
    el.getContext("2d")!.drawImage(image, 0, 0);
  }, [image]);

  const fit = () => {
    const el = box.current;
    if (!el || !width || !height) return;
    const pad = 24;
    const zoom = Math.min(1, (el.clientWidth - pad) / width, (el.clientHeight - pad) / height);
    setView({ zoom, x: (el.clientWidth - width * zoom) / 2, y: (el.clientHeight - height * zoom) / 2 });
  };

  // 새 이미지·크기가 바뀌면 맞춤
  useEffect(() => {
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fitKey 가 바뀔 때만
  }, [fitKey]);

  useEffect(() => {
    onZoom?.(view.zoom);
  }, [view.zoom, onZoom]);

  // 휠 — 포인터 자리를 고정하고 확대·축소 (passive 가 아니어야 페이지 스크롤을 막는다)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      setView((v) => zoomAt(v, px, py, v.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const toImage = (clientX: number, clientY: number): ImagePoint => {
    const r = box.current!.getBoundingClientRect();
    return { x: (clientX - r.left - view.x) / view.zoom, y: (clientY - r.top - view.y) / view.zoom };
  };

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 && e.pointerType === "mouse" && e.button !== 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current = { kind: "pinch", dist: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom };
      return;
    }
    const pan = !captures || e.button === 1 || e.altKey;
    if (pan) {
      gesture.current = { kind: "pan", last: { x: e.clientX, y: e.clientY } };
      return;
    }
    const p = toImage(e.clientX, e.clientY);
    const handle = (e.target as HTMLElement).dataset?.handle;
    const drag: Drag = { start: p, current: p, handle, shift: e.shiftKey };
    gesture.current = { kind: "drag", drag };
    onDrag?.(drag, "start");
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.kind === "pinch") {
      if (pointers.current.size < 2) return;
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = box.current!.getBoundingClientRect();
      setView((v) => zoomAt(v, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, (g.zoom * dist) / g.dist));
      return;
    }
    if (g.kind === "pan") {
      const dx = e.clientX - g.last.x;
      const dy = e.clientY - g.last.y;
      g.last = { x: e.clientX, y: e.clientY };
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
      return;
    }
    g.drag = { ...g.drag, current: toImage(e.clientX, e.clientY), shift: e.shiftKey };
    onDrag?.(g.drag, "move");
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (!g) return;
    if (g.kind === "pinch") {
      if (pointers.current.size === 0) gesture.current = null;
      return;
    }
    gesture.current = null;
    if (g.kind === "drag") {
      const d = g.drag;
      const moved = Math.hypot(d.current.x - d.start.x, d.current.y - d.start.y) * view.zoom;
      if (moved < 3 && !d.handle) onTap?.(d.current);
      onDrag?.(d, "end");
    }
  }

  return (
    <div
      ref={box}
      className={cn("relative h-full w-full touch-none overflow-hidden rounded-md border select-none", CHECKER, className)}
      style={{ cursor: cursor ?? (captures ? "crosshair" : "grab") }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={fit}
    >
      {image && (
        <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px)`, width: width * view.zoom, height: height * view.zoom }}>
          <canvas ref={canvas} className="block h-full w-full" style={{ imageRendering: view.zoom >= 3 ? "pixelated" : "auto" }} />
          {overlay && (
            <svg className="absolute left-0 top-0 h-full w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
              {overlay(view)}
            </svg>
          )}
        </div>
      )}
    </div>
  );
}

function zoomAt(v: View, px: number, py: number, zoom: number): View {
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
  const k = z / v.zoom;
  return { zoom: z, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
}

// ── overlay 조각 ──

/** 바깥을 어둡게 하고 사각형 테두리 + 모서리 손잡이 (자르기·선택) */
export function RectOverlay({ rect, width, height, zoom, dashed, handles }: { rect: { x: number; y: number; w: number; h: number }; width: number; height: number; zoom: number; dashed?: boolean; handles?: boolean }) {
  const s = 1 / zoom; // 화면 1px
  const hs = 5 * s; // 손잡이 반지름(화면 5px)
  const corners = [
    ["nw", rect.x, rect.y], ["ne", rect.x + rect.w, rect.y], ["sw", rect.x, rect.y + rect.h], ["se", rect.x + rect.w, rect.y + rect.h],
  ] as const;
  return (
    <>
      <path fill="black" fillOpacity="0.45" fillRule="evenodd" d={`M0 0H${width}V${height}H0Z M${rect.x} ${rect.y}h${rect.w}v${rect.h}h${-rect.w}Z`} />
      <rect x={rect.x} y={rect.y} width={rect.w} height={rect.h} fill="none" stroke="white" strokeWidth={2 * s} strokeDasharray={dashed ? `${6 * s} ${4 * s}` : undefined} vectorEffect="non-scaling-stroke" />
      {handles && corners.map(([key, x, y]) => (
        <rect key={key} data-handle={key} x={x - hs} y={y - hs} width={hs * 2} height={hs * 2} fill="white" stroke="black" strokeWidth={s} style={{ cursor: key === "nw" || key === "se" ? "nwse-resize" : "nesw-resize" }} />
      ))}
    </>
  );
}
