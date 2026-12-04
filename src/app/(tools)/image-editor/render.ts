// 작업 목록을 차례로 적용해 그리기 — 미리보기(줄인 원본)와 저장(원본 크기)이 같이 쓴다. OffscreenCanvas 만 쓴다
import { packIco } from "@/lib/image";
import { type Op, scaleOp, type Step } from "./ops";
import { adjustColors, applyFilter, boxBlur, colorToAlpha, hexToRgb, mosaic, multiplyAlpha, outlineFor, sharpen } from "./pixels";

export type Masks = ReadonlyMap<string, ImageBitmap>;
type Source = ImageBitmap | OffscreenCanvas;

const FONT = 'system-ui, -apple-system, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const ICO_SIZES = [16, 32, 48, 64, 128, 256];

function canvasOf(w: number, h: number) {
  const c = new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}

/** 긴 변이 maxSide 를 넘으면 줄인 사본과 그 비율 — 미리보기는 줄인 원본에 좌표도 같은 비율로 줄여 그린다(슬라이더가 끊기지 않게) */
export function shrink(source: ImageBitmap, maxSide: number): { canvas: Source; scale: number } {
  const long = Math.max(source.width, source.height);
  if (long <= maxSide) return { canvas: source, scale: 1 };
  const scale = maxSide / long;
  const { c, ctx } = canvasOf(source.width * scale, source.height * scale);
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return { canvas: c, scale };
}

/** 원본에 켜진 단계를 차례로 — scale 은 원본에 견준 source 의 비율(미리보기) */
export function renderSteps(source: Source, steps: readonly Step[], masks: Masks, scale = 1): OffscreenCanvas {
  let { c, ctx } = canvasOf(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  // 연이은 픽셀 연산은 getImageData 한 번으로 묶는다 (큰 사진에서 읽고 쓰는 비용이 연산보다 크다)
  let data: ImageData | null = null;
  const pixels = () => (data ??= ctx.getImageData(0, 0, c.width, c.height));
  const flush = () => {
    if (data) ctx.putImageData(data, 0, 0);
    data = null;
  };
  for (const step of steps) {
    if (!step.on) continue;
    const op = scale === 1 ? step.op : scaleOp(step.op, scale);
    switch (op.kind) {
      case "adjust": {
        const d = pixels();
        adjustColors(d.data, op);
        if (op.blur > 0) boxBlur(d.data, d.width, d.height, op.blur);
        if (op.sharpen > 0) sharpen(d.data, d.width, d.height, op.sharpen);
        break;
      }
      case "filter": applyFilter(pixels().data, op.name); break;
      case "transparent": colorToAlpha(pixels().data, hexToRgb(op.color), op.tolerance); break;
      case "cover": {
        if (op.mode === "mosaic") {
          const d = pixels();
          mosaic(d.data, d.width, d.height, op.rect, op.block);
        } else {
          flush();
          ctx.fillStyle = "#111827";
          ctx.fillRect(op.rect.x, op.rect.y, op.rect.w, op.rect.h);
        }
        break;
      }
      case "mask": {
        const m = masks.get(op.maskId);
        if (!m) break;
        const d = pixels();
        multiplyAlpha(d.data, maskAlpha(m, d.width, d.height));
        if (op.background) {
          flush();
          ctx.globalCompositeOperation = "destination-over";
          ctx.fillStyle = op.background;
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.globalCompositeOperation = "source-over";
        }
        break;
      }
      default: {
        flush();
        ({ c, ctx } = geometryOrDraw(c, ctx, op));
      }
    }
  }
  flush();
  return c;
}

// 마스크 그림(흰 = 남김)을 지금 크기로 맞춰 알파 배열로
function maskAlpha(mask: ImageBitmap, w: number, h: number) {
  const { ctx } = canvasOf(w, h);
  ctx.drawImage(mask, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8ClampedArray(w * h);
  for (let i = 0; i < out.length; i++) out[i] = d[i * 4];
  return out;
}

/** 알파 배열 → 흰색이 남는 부분인 회색 그림(마스크) */
export function alphaToMask(alpha: Uint8ClampedArray, w: number, h: number) {
  const img = new ImageData(w, h);
  for (let i = 0; i < alpha.length; i++) {
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = alpha[i];
    img.data[i * 4 + 3] = 255;
  }
  return createImageBitmap(img);
}

// 크기·좌표를 바꾸거나(자르기·회전·뒤집기·크기) 위에 그리는(지우기·글자·펜·도형) 단계
function geometryOrDraw(c: OffscreenCanvas, ctx: OffscreenCanvasRenderingContext2D, op: Op) {
  switch (op.kind) {
    case "crop": {
      const r = op.rect;
      const next = canvasOf(r.w, r.h);
      next.ctx.drawImage(c, Math.round(r.x), Math.round(r.y), next.c.width, next.c.height, 0, 0, next.c.width, next.c.height);
      return next;
    }
    case "rotate": {
      const sideways = op.turn !== 180;
      const next = canvasOf(sideways ? c.height : c.width, sideways ? c.width : c.height);
      next.ctx.translate(next.c.width / 2, next.c.height / 2);
      next.ctx.rotate((op.turn * Math.PI) / 180);
      next.ctx.drawImage(c, -c.width / 2, -c.height / 2);
      return next;
    }
    case "flip": {
      const next = canvasOf(c.width, c.height);
      next.ctx.translate(op.axis === "x" ? c.width : 0, op.axis === "y" ? c.height : 0);
      next.ctx.scale(op.axis === "x" ? -1 : 1, op.axis === "y" ? -1 : 1);
      next.ctx.drawImage(c, 0, 0);
      return next;
    }
    case "resize": return scaled(c, op.w, op.h);
    case "erase":
      ctx.clearRect(op.rect.x, op.rect.y, op.rect.w, op.rect.h);
      return { c, ctx };
    case "text": drawText(ctx, c.width, c.height, op); return { c, ctx };
    case "pen": {
      const p = op.points;
      if (p.length < 2) return { c, ctx };
      ctx.strokeStyle = op.color;
      ctx.lineWidth = op.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      // 점 사이를 중간점 기준 곡선으로 이어 부드럽게
      for (let i = 2; i < p.length - 2; i += 2) ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
      ctx.lineTo(p[p.length - 2], p[p.length - 1]);
      ctx.stroke();
      return { c, ctx };
    }
    case "shape": {
      ctx.strokeStyle = op.color;
      ctx.fillStyle = op.color;
      ctx.lineWidth = op.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (op.shape === "rect") {
        ctx.strokeRect(Math.min(op.x1, op.x2), Math.min(op.y1, op.y2), Math.abs(op.x2 - op.x1), Math.abs(op.y2 - op.y1));
      } else {
        const angle = Math.atan2(op.y2 - op.y1, op.x2 - op.x1);
        const head = Math.max(8, op.width * 4);
        ctx.beginPath();
        ctx.moveTo(op.x1, op.y1);
        ctx.lineTo(op.x2 - Math.cos(angle) * head * 0.8, op.y2 - Math.sin(angle) * head * 0.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(op.x2, op.y2);
        ctx.lineTo(op.x2 - Math.cos(angle - Math.PI / 6) * head, op.y2 - Math.sin(angle - Math.PI / 6) * head);
        ctx.lineTo(op.x2 - Math.cos(angle + Math.PI / 6) * head, op.y2 - Math.sin(angle + Math.PI / 6) * head);
        ctx.closePath();
        ctx.fill();
      }
      return { c, ctx };
    }
    default:
      return { c, ctx };
  }
}

// 많이 줄일 때는 반씩 여러 번 (한 번에 줄이면 거칠다)
function scaled(c: OffscreenCanvas, w: number, h: number) {
  let cur = c;
  while (cur.width / 2 > w && cur.height / 2 > h) {
    const half = canvasOf(cur.width / 2, cur.height / 2);
    half.ctx.drawImage(cur, 0, 0, half.c.width, half.c.height);
    cur = half.c;
  }
  const next = canvasOf(w, h);
  next.ctx.drawImage(cur, 0, 0, next.c.width, next.c.height);
  return next;
}

function drawText(ctx: OffscreenCanvasRenderingContext2D, w: number, h: number, op: Extract<Op, { kind: "text" }>) {
  if (!op.text.trim()) return;
  const px = Math.max(4, (Math.min(w, h) * op.size) / 100);
  const lines = op.text.split("\n");
  ctx.font = `700 ${px}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = px / 8;
  ctx.strokeStyle = outlineFor(op.color);
  ctx.fillStyle = op.color;
  const lineHeight = px * 1.25;
  const top = op.y * h - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, i) => {
    const y = top + i * lineHeight;
    if (op.outline) ctx.strokeText(line, op.x * w, y);
    ctx.fillText(line, op.x * w, y);
  });
}

export type ExportFormat = "png" | "jpeg" | "webp" | "ico";

/** 결과를 파일로 — width 가 있으면 비율대로 줄여서. JPG 는 투명이 없어 흰 바탕 */
export async function exportCanvas(c: OffscreenCanvas, format: ExportFormat, quality: number, width?: number): Promise<Blob> {
  if (format === "ico") {
    const sizes = ICO_SIZES.filter((s) => s <= Math.max(c.width, c.height, 16));
    const pngs = await Promise.all(sizes.map(async (size) => {
      const k = Math.min(size / c.width, size / c.height);
      const { c: box, ctx } = canvasOf(size, size);
      const dw = Math.round(c.width * k), dh = Math.round(c.height * k);
      ctx.drawImage(c, (size - dw) / 2, (size - dh) / 2, dw, dh);
      return { size, png: new Uint8Array(await (await box.convertToBlob({ type: "image/png" })).arrayBuffer()) };
    }));
    return packIco(pngs);
  }
  const w = width && width > 0 && width !== c.width ? Math.min(width, 8192) : c.width;
  const h = Math.max(1, Math.round((c.height * w) / c.width));
  let out = w === c.width ? c : scaled(c, w, h).c;
  if (format === "jpeg") {
    const bg = canvasOf(out.width, out.height);
    bg.ctx.fillStyle = "#ffffff";
    bg.ctx.fillRect(0, 0, out.width, out.height);
    bg.ctx.drawImage(out, 0, 0);
    out = bg.c;
  }
  return out.convertToBlob({ type: `image/${format}`, quality });
}
