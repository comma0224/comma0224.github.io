"use client";

import type { ReactNode } from "react";
import { IntInput } from "@/components/kit/int-input";
import { Notice } from "@/components/kit/notice";
import { Segmented } from "@/components/kit/segmented";
import { SliderRow } from "@/components/kit/slider-row";
import { ColorField } from "@/components/color-field";
import { Check } from "@/components/form";
import { ProgressBar } from "@/components/progress";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { type ModelId, MODELS } from "@/lib/background-removal";
import { ADJUST_LABEL, type Adjust, type FilterName, NO_ADJUST, type Rect } from "./ops";

// 오른쪽 설정 — 고른 도구의 값. 캔버스 위에서 하는 조작(끌기·누르기)은 Viewport, 여기는 숫자·색·버튼만

export type ToolId = "select" | "crop" | "rotate" | "resize" | "adjust" | "filter" | "background" | "cover" | "text" | "pen" | "shape";
export type BgPhase = { type: "idle" } | { type: "loading"; loaded: number; total: number } | { type: "running" };

export interface Settings {
  cropRatio: string;
  resizeLock: boolean;
  adjust: Adjust;
  bgMode: "remove" | "color";
  bgModel: ModelId;
  bgColor: string; // 투명하게 만들 색
  bgTolerance: number;
  bgFill: string | null; // 배경 제거 뒤 깔 색 (null = 투명)
  coverMode: "mosaic" | "black";
  coverBlock: number;
  text: string;
  textSize: number; // 짧은 변의 %
  textColor: string;
  textOutline: boolean;
  textX: number;
  textY: number;
  penColor: string;
  penWidth: number;
  shapeKind: "rect" | "arrow";
  shapeColor: string;
  shapeWidth: number;
}

export const DEFAULT_SETTINGS: Settings = {
  cropRatio: "free",
  resizeLock: true,
  adjust: NO_ADJUST,
  bgMode: "remove",
  bgModel: "portrait",
  bgColor: "#ffffff",
  bgTolerance: 15,
  bgFill: null,
  coverMode: "mosaic",
  coverBlock: 12,
  text: "",
  textSize: 8,
  textColor: "#ffffff",
  textOutline: true,
  textX: 0.5,
  textY: 0.85,
  penColor: "#ef4444",
  penWidth: 6,
  shapeKind: "rect",
  shapeColor: "#ef4444",
  shapeWidth: 4,
};

export const RATIOS = [
  { value: "free", label: "자유" },
  { value: "1:1", label: "1:1" },
  { value: "4:3", label: "4:3" },
  { value: "3:4", label: "3:4" },
  { value: "16:9", label: "16:9" },
] as const;
export const ratioOf = (key: string) => {
  const [a, b] = key.split(":").map(Number);
  return a && b ? a / b : null;
};

const FILTERS: { key: FilterName; label: string }[] = [
  { key: "gray", label: "흑백" },
  { key: "sepia", label: "세피아" },
  { key: "invert", label: "반전" },
];
const ADJUST_RANGE: Record<keyof Adjust, [number, number]> = {
  brightness: [-100, 100], contrast: [-100, 100], saturation: [-100, 100], temperature: [-100, 100], sharpen: [0, 100], blur: [0, 20],
};
const MODEL_OPTIONS = (Object.keys(MODELS) as ModelId[]).map((id) => ({ value: id, label: MODELS[id].name }));

export interface PanelProps {
  tool: ToolId;
  settings: Settings;
  set: (patch: Partial<Settings>) => void;
  size: { w: number; h: number };
  rect: Rect | null;
  resize: { w: number; h: number };
  setResize: (w: number, h: number) => void;
  bg: { phase: BgPhase; hasMask: boolean; picked: boolean; error: string };
  onRemoveBackground: () => void;
  onApply: () => void;
  onCancel: () => void;
  onErase: () => void;
  onCropToSelection: () => void;
  onRotate: (turn: 90 | 180 | 270) => void;
  onFlip: (axis: "x" | "y") => void;
  onFilter: (name: FilterName) => void;
}

const Buttons = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center gap-inline">{children}</div>;
const Size = ({ rect }: { rect: Rect | null }) => (rect ? <p className="font-mono text-xs text-muted-foreground tabular-nums">{Math.round(rect.w)}×{Math.round(rect.h)}</p> : null);

function ApplyRow({ onApply, onCancel, disabled, extra }: { onApply: () => void; onCancel: () => void; disabled?: boolean; extra?: ReactNode }) {
  return (
    <div className="flex items-center justify-end gap-inline">
      {extra}
      <Button size="sm" variant="outline" onClick={onCancel}>취소</Button>
      <Button size="sm" disabled={disabled} onClick={onApply}>적용</Button>
    </div>
  );
}

export function Panel(p: PanelProps) {
  const { tool, settings: s, set } = p;
  const hasRect = !!p.rect && p.rect.w >= 1 && p.rect.h >= 1;
  switch (tool) {
    case "select":
      return (
        <>
          <Size rect={p.rect} />
          <Buttons>
            <Button size="sm" variant="outline" disabled={!hasRect} onClick={p.onCropToSelection}>선택대로 자르기</Button>
            <Button size="sm" disabled={!hasRect} onClick={p.onErase}>투명하게 지우기</Button>
          </Buttons>
        </>
      );
    case "crop":
      return (
        <>
          <Segmented label="비율" options={RATIOS} value={s.cropRatio} onChange={(v) => set({ cropRatio: v })} />
          <Size rect={p.rect} />
          <ApplyRow onApply={p.onApply} onCancel={p.onCancel} disabled={!hasRect} />
        </>
      );
    case "rotate":
      return (
        <Buttons>
          <Button size="sm" variant="outline" onClick={() => p.onRotate(270)}>↺ 왼쪽</Button>
          <Button size="sm" variant="outline" onClick={() => p.onRotate(90)}>↻ 오른쪽</Button>
          <Button size="sm" variant="outline" onClick={() => p.onRotate(180)}>180°</Button>
          <Button size="sm" variant="outline" onClick={() => p.onFlip("x")}>좌우 뒤집기</Button>
          <Button size="sm" variant="outline" onClick={() => p.onFlip("y")}>상하 뒤집기</Button>
        </Buttons>
      );
    case "resize": {
      const ratio = p.size.w / p.size.h;
      const setW = (w: number) => p.setResize(w, s.resizeLock ? Math.max(1, Math.round(w / ratio)) : p.resize.h);
      const setH = (h: number) => p.setResize(s.resizeLock ? Math.max(1, Math.round(h * ratio)) : p.resize.w, h);
      return (
        <>
          <Buttons>
            {[25, 50, 75].map((pct) => (
              <Button key={pct} size="sm" variant="outline" onClick={() => p.setResize(Math.max(1, Math.round((p.size.w * pct) / 100)), Math.max(1, Math.round((p.size.h * pct) / 100)))}>{pct}%</Button>
            ))}
          </Buttons>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-inline text-sm">
            <IntInput aria-label="너비" min={1} max={20000} value={p.resize.w} onChange={setW} />
            <span className="text-muted-foreground">×</span>
            <IntInput aria-label="높이" min={1} max={20000} value={p.resize.h} onChange={setH} />
          </div>
          <Check checked={s.resizeLock} onChange={(v) => set({ resizeLock: v })}>비율 유지</Check>
          <ApplyRow onApply={p.onApply} onCancel={p.onCancel} disabled={p.resize.w === p.size.w && p.resize.h === p.size.h} />
        </>
      );
    }
    case "adjust":
      return (
        <>
          {(Object.keys(ADJUST_LABEL) as (keyof Adjust)[]).map((k) => (
            <SliderRow key={k} label={ADJUST_LABEL[k]} min={ADJUST_RANGE[k][0]} max={ADJUST_RANGE[k][1]} value={s.adjust[k]} onChange={(v) => set({ adjust: { ...s.adjust, [k]: v } })} />
          ))}
          <ApplyRow
            onApply={p.onApply}
            onCancel={p.onCancel}
            disabled={Object.values(s.adjust).every((v) => v === 0)}
            extra={<Button size="sm" variant="ghost" className="mr-auto" onClick={() => set({ adjust: NO_ADJUST })}>초기화</Button>}
          />
        </>
      );
    case "filter":
      return <Buttons>{FILTERS.map((f) => <Button key={f.key} size="sm" variant="outline" onClick={() => p.onFilter(f.key)}>{f.label}</Button>)}</Buttons>;
    case "background": {
      const busy = p.bg.phase.type !== "idle";
      const percent = p.bg.phase.type === "loading" && p.bg.phase.total ? p.bg.phase.loaded / p.bg.phase.total : 0;
      return (
        <>
          <Segmented label="방식" options={[{ value: "remove", label: "배경 제거" }, { value: "color", label: "배경색 투명" }]} value={s.bgMode} onChange={(v) => !busy && set({ bgMode: v })} />
          {s.bgMode === "remove" ? (
            <>
              <Segmented label="모델" options={MODEL_OPTIONS} value={s.bgModel} onChange={(v) => !busy && set({ bgModel: v })} />
              <p className="text-xs text-muted-foreground">{MODELS[s.bgModel].size}</p>
              {p.bg.phase.type === "loading" && <ProgressBar value={percent} label="모델 내려받기" />}
              {p.bg.phase.type === "running" && <p className="text-xs text-muted-foreground">배경을 찾고 있어요.</p>}
              {p.bg.error && <Notice variant="danger">{p.bg.error}</Notice>}
              {!p.bg.hasMask ? (
                <div><Button size="sm" disabled={busy} onClick={p.onRemoveBackground}>배경 지우기</Button></div>
              ) : (
                <>
                  <Segmented label="바탕" options={[{ value: "clear", label: "투명" }, { value: "fill", label: "배경색" }]} value={s.bgFill === null ? "clear" : "fill"} onChange={(v) => set({ bgFill: v === "clear" ? null : (s.bgFill ?? "#ffffff") })} />
                  {s.bgFill !== null && <ColorField label="배경" value={s.bgFill} onChange={(v) => set({ bgFill: v })} />}
                  <ApplyRow onApply={p.onApply} onCancel={p.onCancel} />
                </>
              )}
            </>
          ) : (
            <>
              <ColorField label="지울" value={s.bgColor} onChange={(v) => set({ bgColor: v })} />
              <SliderRow label="허용 범위" min={0} max={100} value={s.bgTolerance} onChange={(v) => set({ bgTolerance: v })} />
              <ApplyRow onApply={p.onApply} onCancel={p.onCancel} disabled={!p.bg.picked} />
            </>
          )}
        </>
      );
    }
    case "cover":
      return (
        <>
          <Segmented label="방식" options={[{ value: "mosaic", label: "모자이크" }, { value: "black", label: "검게 칠하기" }]} value={s.coverMode} onChange={(v) => set({ coverMode: v })} />
          {s.coverMode === "mosaic" && <SliderRow label="칸 크기" min={4} max={80} unit="px" value={s.coverBlock} onChange={(v) => set({ coverBlock: v })} />}
          <ApplyRow onApply={p.onApply} onCancel={p.onCancel} disabled={!hasRect} />
        </>
      );
    case "text":
      return (
        <>
          <Textarea rows={2} placeholder="넣을 글자" aria-label="넣을 글자" value={s.text} onChange={(e) => set({ text: e.target.value })} />
          <SliderRow label="크기" min={2} max={40} unit="%" value={s.textSize} onChange={(v) => set({ textSize: v })} />
          <ColorField label="글자" value={s.textColor} onChange={(v) => set({ textColor: v })} />
          <Check checked={s.textOutline} onChange={(v) => set({ textOutline: v })}>테두리</Check>
          <ApplyRow onApply={p.onApply} onCancel={p.onCancel} disabled={!s.text.trim()} />
        </>
      );
    case "pen":
      return (
        <>
          <ColorField label="펜" value={s.penColor} onChange={(v) => set({ penColor: v })} />
          <SliderRow label="굵기" min={1} max={60} unit="px" value={s.penWidth} onChange={(v) => set({ penWidth: v })} />
        </>
      );
    case "shape":
      return (
        <>
          <Segmented label="도형" options={[{ value: "rect", label: "사각형" }, { value: "arrow", label: "화살표" }]} value={s.shapeKind} onChange={(v) => set({ shapeKind: v })} />
          <ColorField label="도형" value={s.shapeColor} onChange={(v) => set({ shapeColor: v })} />
          <SliderRow label="굵기" min={1} max={40} unit="px" value={s.shapeWidth} onChange={(v) => set({ shapeWidth: v })} />
        </>
      );
  }
}
