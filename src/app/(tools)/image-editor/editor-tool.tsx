"use client";

import { Blend, Crop, Download, Eye, EyeOff, Grid3x3, Maximize, MousePointer2, PenLine, Redo2, RotateCw, Scaling, Shapes, SlidersHorizontal, Type, Undo2, WandSparkles } from "lucide-react";
import { type ComponentType, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { FileButton } from "@/components/kit/file-button";
import { FileDrop, usePastedFile } from "@/components/kit/file-drop";
import { RemoveButton } from "@/components/remove-button";
import { Spinner } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { removeBackground } from "@/lib/background-removal";
import { toHex6 } from "@/lib/color";
import { baseName, loadImage } from "@/lib/image";
import { cn } from "@/lib/utils";
import { ExportDialog } from "./export-dialog";
import { active, canRedo, canUndo, EMPTY_HISTORY, type History, push, redo, remove, removable, toggle, undo } from "./history";
import { clampRect, describe, isGeometry, newId, NO_ADJUST, type Op, type Rect, sizeAfter, type Step } from "./ops";
import { type BgPhase, DEFAULT_SETTINGS, Panel, ratioOf, type Settings, type ToolId } from "./panel";
import { alphaToMask, exportCanvas, renderSteps, shrink } from "./render";
import { type Drag, type ImagePoint, RectOverlay, Viewport } from "./viewport";

// 이미지 편집기 — 원본 + 작업 목록(비파괴). 미리보기는 긴 변 1600px 로 줄인 원본에 그리고, 저장할 때만 원본 크기로 다시 그린다
// 화면: 작업 줄 / 왼쪽 도구 줄 · 가운데 캔버스(Viewport) · 오른쪽 설정(Panel)+작업 목록

const PREVIEW_SIDE = 1600;
const PENDING_ID = "pending";

const TOOLS: { id: ToolId; name: string; Icon: ComponentType<{ className?: string }> }[] = [
  { id: "select", name: "선택", Icon: MousePointer2 },
  { id: "crop", name: "자르기", Icon: Crop },
  { id: "rotate", name: "회전", Icon: RotateCw },
  { id: "resize", name: "크기", Icon: Scaling },
  { id: "adjust", name: "보정", Icon: SlidersHorizontal },
  { id: "filter", name: "필터", Icon: Blend },
  { id: "background", name: "배경", Icon: WandSparkles },
  { id: "cover", name: "가리기", Icon: Grid3x3 },
  { id: "text", name: "글자", Icon: Type },
  { id: "pen", name: "펜", Icon: PenLine },
  { id: "shape", name: "도형", Icon: Shapes },
];
/** 포인터로 캔버스 위에 그리는 도구 (끌기가 이동이 아니라 도구 동작) */
const DRAWING: ReadonlySet<ToolId> = new Set(["select", "crop", "background", "cover", "text", "pen", "shape"]);
const RECT_TOOLS: ReadonlySet<ToolId> = new Set(["select", "crop", "cover"]);

interface Work {
  name: string;
  source: ImageBitmap;
  preview: { canvas: ImageBitmap | OffscreenCanvas; scale: number };
}
type Pts = { x1: number; y1: number; x2: number; y2: number };
type RectDrag = { mode: "new" | "move" | "resize"; start: Rect | null; anchor?: ImagePoint };

// 고정점에서 포인터까지 사각형 — 비율이 있으면 맞추고 이미지 밖으로 나가지 않게 줄임
function fromAnchor(a: ImagePoint, p: ImagePoint, ratio: number | null, width: number, height: number): Rect {
  const px = Math.min(width, Math.max(0, p.x));
  const py = Math.min(height, Math.max(0, p.y));
  let w = Math.abs(px - a.x);
  let h = Math.abs(py - a.y);
  if (ratio && w > 0 && h > 0) {
    if (w / h > ratio) h = w / ratio;
    else w = h * ratio;
    const availW = px < a.x ? a.x : width - a.x;
    const availH = py < a.y ? a.y : height - a.y;
    const k = Math.min(1, availW / w, availH / h);
    w *= k;
    h *= k;
  }
  return { x: px < a.x ? a.x - w : a.x, y: py < a.y ? a.y - h : a.y, w, h };
}

const inside = (p: ImagePoint, r: Rect) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// 비율에 맞는 가장 큰 가운데 영역
function fitRect(width: number, height: number, ratio: number | null): Rect {
  if (!ratio) return { x: 0, y: 0, w: width, h: height };
  const w = Math.min(width, height * ratio);
  const h = w / ratio;
  return { x: (width - w) / 2, y: (height - h) / 2, w, h };
}

const roundRect = (r: Rect): Rect => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.max(1, Math.round(r.w)), h: Math.max(1, Math.round(r.h)) });

export function EditorTool() {
  const [work, setWork] = useState<Work | null>(null);
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const [tool, setTool] = useState<ToolId | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [rect, setRect] = useState<Rect | null>(null);
  const [stroke, setStroke] = useState<number[] | null>(null);
  const [shapePts, setShapePts] = useState<Pts | null>(null);
  const [resizeState, setResizeState] = useState<{ key: string; w: number; h: number } | null>(null);
  const [maskId, setMaskId] = useState<string | null>(null);
  const [bgPhase, setBgPhase] = useState<BgPhase>({ type: "idle" });
  const [bgError, setBgError] = useState("");
  const [bgPicked, setBgPicked] = useState(false);
  const [rendered, setRendered] = useState<OffscreenCanvas | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fitCount, setFitCount] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const masks = useRef(new Map<string, ImageBitmap>());
  const rectDrag = useRef<RectDrag | null>(null);
  const workRef = useRef(work);

  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const steps = active(history);
  const size = work ? sizeAfter(work.source.width, work.source.height, steps) : { w: 0, h: 0 };
  const sizeKey = `${size.w}x${size.h}`;
  const resize = resizeState?.key === sizeKey ? resizeState : { w: size.w, h: size.h };

  // 지금 도구가 캔버스에 미리 보여 주는 작업 (적용 전)
  const pending = useMemo<Op | null>(() => {
    if (!tool || !work) return null;
    switch (tool) {
      case "adjust": return Object.values(settings.adjust).some((v) => v !== 0) ? { kind: "adjust", ...settings.adjust } : null;
      case "background":
        if (settings.bgMode === "remove") return maskId ? { kind: "mask", maskId, background: settings.bgFill } : null;
        return bgPicked ? { kind: "transparent", color: settings.bgColor, tolerance: settings.bgTolerance } : null;
      case "cover": return rect && rect.w >= 1 && rect.h >= 1 ? { kind: "cover", mode: settings.coverMode, block: settings.coverBlock, rect } : null;
      case "text": return settings.text.trim()
        ? { kind: "text", text: settings.text, x: settings.textX, y: settings.textY, size: settings.textSize, color: settings.textColor, outline: settings.textOutline }
        : null;
      default: return null;
    }
  }, [tool, work, settings, maskId, bgPicked, rect]);

  const previewSteps = useMemo<Step[]>(() => (pending ? [...steps, { id: PENDING_ID, on: true, op: pending }] : steps), [steps, pending]);

  // 그리기 — 잠깐 기다렸다가(밀대를 끄는 동안 몰리지 않게) 줄인 원본에
  useEffect(() => {
    if (!work) return;
    const t = setTimeout(() => {
      try {
        setRendered(renderSteps(work.preview.canvas, previewSteps, masks.current, work.preview.scale));
      } catch {
        toast("그리지 못했어요..", "danger");
      }
    }, 30);
    return () => clearTimeout(t);
  }, [work, previewSteps]);

  /** 원본 크기로 그려 파일로 */
  const renderFull = (format: Parameters<typeof exportCanvas>[1], quality: number, width?: number) => {
    if (!work) return Promise.reject(new Error("no work"));
    return exportCanvas(renderSteps(work.source, steps, masks.current), format, quality, width);
  };

  // 손댄 그림이 있는 채로 닫거나 새로고침하면 한 번 묻는다 (보관하지 않아서)
  const edited = history.steps.length > 0;
  useEffect(() => {
    if (!edited) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edited]);

  // ── 열기 ──
  async function openFile(file: File | undefined) {
    if (!file || busy) return;
    setBusy(true);
    try {
      const source = await loadImage(file);
      workRef.current?.source.close();
      masks.current.forEach((m) => m.close());
      masks.current.clear();
      const next = { name: baseName(file.name), source, preview: shrink(source, PREVIEW_SIDE) };
      workRef.current = next;
      setWork(next);
      setHistory(EMPTY_HISTORY);
      setRendered(null);
      resetTool();
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  }
  usePastedFile("image/", (f) => void openFile(f));

  // ── 도구 ──
  function resetTool() {
    setTool(null);
    setRect(null);
    setStroke(null);
    setShapePts(null);
    setMaskId(null);
    setBgPicked(false);
    setBgError("");
    set({ adjust: NO_ADJUST });
  }

  function pickTool(id: ToolId) {
    if (!work) return;
    if (tool === id) return resetTool();
    resetTool();
    setTool(id);
    setRect(id === "crop" ? fitRect(size.w, size.h, ratioOf(settings.cropRatio)) : null);
  }

  const change = (fn: (h: History) => History) => setHistory(fn);
  const commit = (op: Op) => change((h) => push(h, op));

  function apply() {
    if (!work || !tool) return;
    switch (tool) {
      case "crop":
        cropTo(rect);
        return resetTool();
      case "resize":
        if (resize.w !== size.w || resize.h !== size.h) commit({ kind: "resize", w: resize.w, h: resize.h });
        return resetTool();
      case "adjust":
        if (pending) commit(pending);
        return set({ adjust: NO_ADJUST });
      case "background":
        if (pending) commit(pending);
        return resetTool();
      case "cover":
        if (pending) commit(pending);
        return setRect(null);
      case "text":
        if (pending) commit(pending);
        return set({ text: "" });
      default:
    }
  }

  function erase() {
    if (rect && rect.w >= 1 && rect.h >= 1) commit({ kind: "erase", rect: roundRect(rect) });
    setRect(null);
  }

  // 이미지 전체를 고른 채 적용하면 바뀌는 게 없다 — 빈 '자르기' 단계를 쌓지 않는다(자르기 단계는 뒤 단계가 있으면 뺄 수도 없다)
  function cropTo(r: Rect | null) {
    if (!r || r.w < 1 || r.h < 1) return;
    const g = roundRect(r);
    if (g.x === 0 && g.y === 0 && g.w === size.w && g.h === size.h) return;
    commit({ kind: "crop", rect: g });
  }

  async function runRemoveBackground() {
    if (!work || bgPhase.type !== "idle") return;
    setBgError("");
    setBgPhase({ type: "loading", loaded: 0, total: 0 });
    const key = work;
    let image: Blob;
    try {
      image = await renderFull("png", 1);
    } catch {
      setBgError("이미지를 준비하지 못했어요..");
      return setBgPhase({ type: "idle" });
    }
    removeBackground(settings.bgModel, image, async (data) => {
      if (data.type === "loading") setBgPhase({ type: "loading", loaded: data.loaded, total: data.total });
      else if (data.type === "running") setBgPhase({ type: "running" });
      else if (data.type === "done") {
        const id = newId();
        masks.current.set(id, await alphaToMask(data.mask, data.width, data.height));
        if (workRef.current === key) setMaskId(id);
        setBgPhase({ type: "idle" });
      } else {
        setBgError("배경을 지우지 못했어요.. 인터넷 연결을 확인하고 다시 해 주세요");
        setBgPhase({ type: "idle" });
      }
    });
  }

  // 캔버스에서 색 고르기 (배경색 투명) — 미리보기에서 읽는다
  function pickColor(p: ImagePoint) {
    if (!rendered) return;
    const k = rendered.width / size.w;
    const ctx = rendered.getContext("2d")!;
    const [r, g, b] = ctx.getImageData(Math.min(rendered.width - 1, Math.floor(p.x * k)), Math.min(rendered.height - 1, Math.floor(p.y * k)), 1, 1).data;
    set({ bgColor: toHex6({ r, g, b }) });
    setBgPicked(true);
  }

  // ── 캔버스 조작 ──
  function onTap(p: ImagePoint) {
    if (tool === "background" && settings.bgMode === "color") pickColor(p);
    else if (tool === "text") set({ textX: clamp01(p.x / size.w), textY: clamp01(p.y / size.h) });
  }

  function onDrag(d: Drag, phase: "start" | "move" | "end") {
    if (!work || !tool) return;
    if (RECT_TOOLS.has(tool)) return rectDragging(d, phase, tool === "crop" ? ratioOf(settings.cropRatio) : null);
    if (tool === "text") return set({ textX: clamp01(d.current.x / size.w), textY: clamp01(d.current.y / size.h) });
    if (tool === "pen") {
      if (phase === "start") return setStroke([d.start.x, d.start.y]);
      if (phase === "move") return setStroke((s) => (s ? [...s, d.current.x, d.current.y] : s));
      const pts = stroke ? [...stroke, d.current.x, d.current.y] : null;
      setStroke(null);
      if (pts && pts.length >= 4) commit({ kind: "pen", points: pts.map((v) => Math.round(v * 10) / 10), color: settings.penColor, width: settings.penWidth });
      return;
    }
    if (tool === "shape") {
      const pts = { x1: d.start.x, y1: d.start.y, x2: d.current.x, y2: d.current.y };
      if (phase !== "end") return setShapePts(pts);
      setShapePts(null);
      if (Math.hypot(pts.x2 - pts.x1, pts.y2 - pts.y1) >= 2) {
        commit({ kind: "shape", shape: settings.shapeKind, x1: Math.round(pts.x1), y1: Math.round(pts.y1), x2: Math.round(pts.x2), y2: Math.round(pts.y2), color: settings.shapeColor, width: settings.shapeWidth });
      }
    }
  }

  function rectDragging(d: Drag, phase: "start" | "move" | "end", ratio: number | null) {
    if (phase === "start") {
      if (d.handle && rect) {
        const anchor = { x: d.handle.endsWith("w") ? rect.x + rect.w : rect.x, y: d.handle.startsWith("n") ? rect.y + rect.h : rect.y };
        rectDrag.current = { mode: "resize", start: rect, anchor };
      } else if (rect && inside(d.start, rect)) rectDrag.current = { mode: "move", start: rect };
      else rectDrag.current = { mode: "new", start: rect };
    }
    const g = rectDrag.current;
    if (!g) return;
    const next = g.mode === "move" && g.start
      ? clampRect({ ...g.start, x: g.start.x + d.current.x - d.start.x, y: g.start.y + d.current.y - d.start.y }, size.w, size.h)
      : fromAnchor(g.anchor ?? { x: Math.min(size.w, Math.max(0, d.start.x)), y: Math.min(size.h, Math.max(0, d.start.y)) }, d.current, ratio, size.w, size.h);
    if (phase === "end") {
      rectDrag.current = null;
      if (next.w < 2 || next.h < 2) return setRect(g.mode === "new" ? null : g.start);
    }
    setRect(next);
  }

  // ── 키보드 ──
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]") || exporting || !work) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    if (mod && k === "z") {
      e.preventDefault();
      change(e.shiftKey ? redo : undo);
    } else if (mod && k === "y") {
      e.preventDefault();
      change(redo);
    } else if ((e.key === "Delete" || e.key === "Backspace") && tool === "select" && rect) {
      e.preventDefault();
      erase();
    } else if (e.key === "Escape" && tool) resetTool();
    else if (e.key === "Enter" && (tool === "crop" || tool === "cover" || tool === "text")) apply();
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // ── 화면 ──
  const toolName = TOOLS.find((t) => t.id === tool)?.name;

  if (!work) {
    return busy ? (
      <div className="flex min-h-72 items-center justify-center"><Spinner /></div>
    ) : (
      <FileDrop accept="image/*" onFiles={(f) => void openFile(f[0])}>이미지 놓기 · 고르기 · 붙여 넣기</FileDrop>
    );
  }

  return (
    <div className="flex flex-col gap-group">
      <div className="flex flex-wrap items-center gap-inline">
        <FileButton accept="image/*" label="열기" onFile={(f) => void openFile(f)} />
        <Button size="icon-sm" variant="ghost" title="되돌리기 (Ctrl+Z)" aria-label="되돌리기" disabled={!canUndo(history)} onClick={() => change(undo)}><Undo2 /></Button>
        <Button size="icon-sm" variant="ghost" title="다시 하기 (Ctrl+Y)" aria-label="다시 하기" disabled={!canRedo(history)} onClick={() => change(redo)}><Redo2 /></Button>
        <Button size="icon-sm" variant="ghost" title="화면에 맞추기" aria-label="화면에 맞추기" onClick={() => setFitCount((n) => n + 1)}><Maximize /></Button>
        <Button size="sm" className="ml-auto" onClick={() => setExporting(true)}><Download aria-hidden /> 저장</Button>
      </div>

      <div className="flex flex-col gap-group @3xl:flex-row">
        <nav aria-label="도구" className="flex flex-wrap gap-tight @3xl:w-11 @3xl:flex-col">
          {TOOLS.map(({ id, name, Icon }) => (
            <Button
              key={id}
              size="icon-sm"
              variant="ghost"
              title={name}
              aria-label={name}
              aria-pressed={tool === id}
              className="size-9 aria-pressed:bg-primary-soft aria-pressed:text-primary-text"
              onClick={() => pickTool(id)}
            >
              <Icon />
            </Button>
          ))}
        </nav>

        <div className="flex min-w-0 flex-1 flex-col gap-tight">
          <div className="relative h-[60vh] min-h-72">
            <Viewport
              image={rendered}
              width={size.w}
              height={size.h}
              captures={!!tool && DRAWING.has(tool)}
              cursor={tool === "text" || tool === "background" || tool === "pen" ? "crosshair" : undefined}
              fitKey={`${work.name}:${work.source.width}:${sizeKey}:${fitCount}`}
              onZoom={setZoom}
              onTap={onTap}
              onDrag={onDrag}
              overlay={(view) => (
                <>
                  {rect && tool && RECT_TOOLS.has(tool) && <RectOverlay rect={rect} width={size.w} height={size.h} zoom={view.zoom} dashed={tool === "select"} handles />}
                  {stroke && stroke.length >= 2 && (
                    <polyline points={stroke.join(" ")} fill="none" stroke={settings.penColor} strokeWidth={settings.penWidth} strokeLinecap="round" strokeLinejoin="round" />
                  )}
                  {shapePts && settings.shapeKind === "rect" && (
                    <rect x={Math.min(shapePts.x1, shapePts.x2)} y={Math.min(shapePts.y1, shapePts.y2)} width={Math.abs(shapePts.x2 - shapePts.x1)} height={Math.abs(shapePts.y2 - shapePts.y1)} fill="none" stroke={settings.shapeColor} strokeWidth={settings.shapeWidth} />
                  )}
                  {shapePts && settings.shapeKind === "arrow" && (
                    <line x1={shapePts.x1} y1={shapePts.y1} x2={shapePts.x2} y2={shapePts.y2} stroke={settings.shapeColor} strokeWidth={settings.shapeWidth} strokeLinecap="round" />
                  )}
                </>
              )}
            />
            {(busy || !rendered) && <div className="absolute inset-0 flex items-center justify-center"><Spinner /></div>}
          </div>
          <p className="flex flex-wrap items-center gap-x-inline text-xs text-muted-foreground">
            <span className="truncate">{work.name}</span>
            <span className="font-mono tabular-nums">{size.w}×{size.h}</span>
            <span className="font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
          </p>
        </div>

        <aside className="flex w-full shrink-0 flex-col gap-group @3xl:w-64">
          {tool && (
            <section className="flex flex-col gap-inline">
              <h3 className="text-sm font-medium">{toolName}</h3>
              <Panel
                tool={tool}
                settings={settings}
                set={set}
                size={size}
                rect={rect}
                resize={resize}
                setResize={(w, h) => setResizeState({ key: sizeKey, w, h })}
                bg={{ phase: bgPhase, hasMask: !!maskId, picked: bgPicked, error: bgError }}
                onRemoveBackground={() => void runRemoveBackground()}
                onApply={apply}
                onCancel={resetTool}
                onErase={erase}
                onCropToSelection={() => {
                  cropTo(rect);
                  resetTool();
                }}
                onRotate={(turn) => commit({ kind: "rotate", turn })}
                onFlip={(axis) => commit({ kind: "flip", axis })}
                onFilter={(name) => commit({ kind: "filter", name })}
              />
            </section>
          )}
          {steps.length > 0 && (
            <section className="flex flex-col gap-inline">
              <h3 className="text-sm font-medium">작업 목록</h3>
              <ol className="flex flex-col gap-tight">
                {steps.map((s, i) => (
                  <li key={s.id} className={cn("flex h-8 items-center gap-tight rounded-md border pl-inline text-xs", !s.on && "text-muted-foreground")}>
                    <span className="w-4 shrink-0 font-mono tabular-nums text-muted-foreground">{i + 1}</span>
                    <span className={cn("min-w-0 flex-1 truncate", !s.on && "line-through")}>{describe(s.op)}</span>
                    {!isGeometry(s.op) && (
                      <Button size="icon-sm" variant="ghost" title={s.on ? "끄기" : "켜기"} aria-label={s.on ? "끄기" : "켜기"} onClick={() => change((h) => toggle(h, s.id))}>
                        {s.on ? <Eye /> : <EyeOff />}
                      </Button>
                    )}
                    {removable(history, s.id) && <RemoveButton label="삭제" onClick={() => change((h) => remove(h, s.id))} />}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>

      <ExportDialog open={exporting} onClose={() => setExporting(false)} name={work.name} size={size} render={renderFull} />
    </div>
  );
}
