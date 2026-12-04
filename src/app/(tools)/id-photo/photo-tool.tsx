"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { FileButton } from "@/components/kit/file-button";
import { FileDrop } from "@/components/kit/file-drop";
import { Labeled } from "@/components/kit/labeled";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { SliderRow } from "@/components/kit/slider-row";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { removeBackground, stopRemoval } from "@/lib/background-removal";
import { download } from "@/lib/download";
import { baseName, loadImage } from "@/lib/image";
import { clampCrop, type Crop, drawCrop, mmToPx, PRINT, printGrid, SPECS, withDpi } from "./photo";

type Background = "original" | "white" | "blue" | "custom";
const BACKGROUNDS = [{ value: "original", label: "원본" }, { value: "white", label: "흰색" }, { value: "blue", label: "하늘색" }, { value: "custom", label: "직접" }] as const;
const BG_COLOR: Partial<Record<Background, string>> = { white: "#ffffff", blue: "#dceaf7" };
const SPEC_OPTIONS = SPECS.map((s) => ({ value: s.id, label: `${s.name}(${s.width / 10}×${s.height / 10}cm) · ${s.note}` }));
const START: Crop = { zoom: 1, x: 0, y: 0 };
const PREVIEW_WIDTH = 240;

export function PhotoTool() {
  const [source, setSource] = useState<{ name: string; bitmap: ImageBitmap; file: File } | null>(null);
  const [specId, setSpecId] = useState(SPECS[1].id);
  const [crop, setCrop] = useState<Crop>(START);
  const [background, setBackground] = useState<Background>("original");
  const [customColor, setCustomColor] = useState("#ffffff");
  const [mask, setMask] = useState<{ bitmap: ImageBitmap; alpha: Uint8ClampedArray } | null>(null);
  const [working, setWorking] = useState<ImageBitmap | null>(null); // 배경을 바꾼 사진
  const [loading, setLoading] = useState<{ value: number } | null>(null);
  const [guide, setGuide] = useState(true);
  const [error, setError] = useState("");
  const preview = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; crop: Crop } | null>(null);

  const spec = SPECS.find((s) => s.id === specId)!;
  const outW = mmToPx(spec.width);
  const outH = mmToPx(spec.height);
  const color = background === "custom" ? customColor : BG_COLOR[background];
  const image = background !== "original" && working ? working : source?.bitmap;
  const { cols, rows } = printGrid(spec);

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const bitmap = await loadImage(file);
      source?.bitmap.close();
      setSource({ name: baseName(file.name), bitmap, file });
      setCrop(START);
      setMask(null);
      setWorking(null);
      setBackground("original");
      setError("");
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  // 배경을 바꾸려면 인물 마스크가 필요 — 처음 고를 때 한 번 만든다
  function chooseBackground(next: Background) {
    if (loading) return;
    setBackground(next);
    if (next === "original" || !source || mask?.bitmap === source.bitmap) return;
    const bitmap = source.bitmap;
    setLoading({ value: 0 });
    setError("");
    removeBackground("portrait", source.file, (data) => {
      if (data.type === "loading") setLoading({ value: data.total ? data.loaded / data.total : 0 });
      else if (data.type === "done") {
        setMask({ bitmap, alpha: data.mask });
        setLoading(null);
      } else if (data.type === "error") {
        setLoading(null);
        setBackground("original");
        setError("배경을 바꾸지 못했어요.. 인터넷 연결을 확인하고 다시 해 주세요");
      }
    });
  }

  function stop() {
    stopRemoval();
    setLoading(null);
    setBackground("original");
  }

  // 인물만 남긴 사진 — 마스크가 나오면 한 번만 만든다(배경색을 바꿀 때마다 화소를 다시 돌지 않게)
  const cut = useMemo(() => {
    if (!source || !mask || mask.bitmap !== source.bitmap) return null;
    const { width, height } = source.bitmap;
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(source.bitmap, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height);
    for (let i = 0; i < mask.alpha.length; i++) pixels.data[i * 4 + 3] = mask.alpha[i];
    ctx.putImageData(pixels, 0, 0);
    return canvas;
  }, [source, mask]);

  // 배경색을 입힌 사진
  useEffect(() => {
    if (!cut || !color) return;
    let cancelled = false;
    const canvas = new OffscreenCanvas(cut.width, cut.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cut, 0, 0);
    void createImageBitmap(canvas).then((bitmap) => {
      if (cancelled) return bitmap.close();
      setWorking((old) => {
        old?.close();
        return bitmap;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [cut, color]);

  useEffect(() => {
    const el = preview.current;
    if (!el || !image) return;
    el.width = outW;
    el.height = outH;
    const ctx = el.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
    drawCrop(ctx, image, outW, outH, crop);
  }, [image, crop, outW, outH]);

  // 규격을 바꾸면 틀 비율이 달라져 옮긴 자리를 다시 맞춘다(빈 곳이 생기지 않게)
  function changeSpec(id: string) {
    setSpecId(id);
    const next = SPECS.find((s) => s.id === id)!;
    if (image) setCrop((c) => clampCrop(c, image.width, image.height, mmToPx(next.width), mmToPx(next.height)));
  }
  function setZoom(zoom: number) {
    if (image) setCrop((c) => clampCrop({ ...c, zoom }, image.width, image.height, outW, outH));
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const start = drag.current;
    if (!start || !image) return;
    const box = e.currentTarget.getBoundingClientRect();
    setCrop(clampCrop({ ...start.crop, x: start.crop.x + (e.clientX - start.x) / box.width, y: start.crop.y + (e.clientY - start.y) / box.height }, image.width, image.height, outW, outH));
  }

  function render(width: number, height: number, draw: (ctx: OffscreenCanvasRenderingContext2D) => void, filename: string) {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    draw(ctx);
    canvas.convertToBlob({ type: "image/jpeg", quality: 0.95 }).then(withDpi).then((blob) => download(blob, filename)).catch(() => toast("저장하지 못했어요..", "danger"));
  }

  function saveOne() {
    if (image && source) render(outW, outH, (ctx) => drawCrop(ctx, image, outW, outH, crop), `${source.name}-${spec.name}.jpg`);
  }

  // 4×6 인화지에 여러 장 — 남는 여백은 가운데로, 자르기 선은 연한 회색
  function savePrint() {
    if (!image || !source) return;
    const one = new OffscreenCanvas(outW, outH);
    const oneCtx = one.getContext("2d")!;
    oneCtx.fillStyle = "#ffffff";
    oneCtx.fillRect(0, 0, outW, outH);
    drawCrop(oneCtx, image, outW, outH, crop);
    const left = (PRINT.width - (cols * spec.width + (cols - 1) * PRINT.gap)) / 2;
    const top = (PRINT.height - (rows * spec.height + (rows - 1) * PRINT.gap)) / 2;
    render(mmToPx(PRINT.width), mmToPx(PRINT.height), (ctx) => {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = mmToPx(left + c * (spec.width + PRINT.gap));
          const y = mmToPx(top + r * (spec.height + PRINT.gap));
          ctx.drawImage(one, x, y, outW, outH);
          ctx.strokeStyle = "#dddddd";
          ctx.lineWidth = 1;
          ctx.strokeRect(x - 0.5, y - 0.5, outW + 1, outH + 1);
        }
      }
    }, `${source.name}-${spec.name}-4x6.jpg`);
  }

  return (
    <Columns>
      <Section title="사진" action={source && <FileButton accept="image/*" label="다른 사진" onFile={(f) => void pick(f)} />}>
        {!source ? (
          <FileDrop accept="image/*" onFiles={(f) => void pick(f[0])}>정면 사진 놓기 · 고르기</FileDrop>
        ) : (
          <>
            <Labeled label="규격"><Pick aria-label="규격" options={SPEC_OPTIONS} value={specId} onChange={changeSpec} /></Labeled>
            <SliderRow label="확대" value={Math.round(crop.zoom * 100)} min={100} max={400} unit="%" onChange={(v) => setZoom(v / 100)} />
            <div className="flex flex-col gap-inline">
              <span className="text-sm font-medium">배경</span>
              <div className="flex flex-wrap items-center gap-inline">
                <Segmented options={BACKGROUNDS} value={background} onChange={chooseBackground} label="배경" />
                {background === "custom" && <input type="color" aria-label="배경색" value={customColor} onChange={(e) => setCustomColor(e.target.value)} className="size-8 cursor-pointer rounded-md border border-input bg-transparent" />}
              </div>
              {loading && (
                <div className="flex flex-col gap-tight">
                  <div className="flex items-center gap-inline">
                    <span className="flex-1 text-xs text-muted-foreground">인물 인식 모델을 받고 있어요. {Math.round(loading.value * 100)}%</span>
                    <Button size="sm" variant="outline" onClick={stop}>멈추기</Button>
                  </div>
                  <ProgressBar value={loading.value} label="모델 받기" />
                </div>
              )}
              {error && <Notice variant="danger">{error}</Notice>}
            </div>
          </>
        )}
      </Section>

      <Section title="미리보기" action={
        <>
          <Button size="sm" variant="outline" disabled={!image} onClick={saveOne}>한 장 저장</Button>
          <Button size="sm" disabled={!image} onClick={savePrint}>인화지 저장</Button>
        </>
      }>
        {image && (
          <>
            <div className="flex justify-center rounded-md border p-group">
              <div className="relative" style={{ width: PREVIEW_WIDTH }}>
                <canvas
                  ref={preview}
                  aria-label="미리보기 — 끌어서 자리를 맞춰요"
                  title="끌어서 자리를 맞춰요"
                  className="block w-full cursor-move touch-none"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    drag.current = { x: e.clientX, y: e.clientY, crop };
                  }}
                  onPointerMove={onPointerMove}
                  onPointerUp={() => (drag.current = null)}
                  onPointerCancel={() => (drag.current = null)}
                />
                {/* 얼굴 자리 안내 — 여권 기준 얼굴 길이 약 75%, 정수리가 위에서 약 10% */}
                {guide && <div className="pointer-events-none absolute inset-x-[22%] top-[10%] bottom-[15%] rounded-[50%] border border-dashed border-primary" />}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-inline">
              <Check checked={guide} onChange={setGuide}>얼굴 자리 안내</Check>
              <span className="text-xs text-muted-foreground">{outW}×{outH}px · 인화지(4×6) 한 장에 {cols * rows}장</span>
            </div>
          </>
        )}
      </Section>
    </Columns>
  );
}
