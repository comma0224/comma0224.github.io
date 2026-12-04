// 브라우저 캔버스로 이미지 형식·크기 변환, ICO 는 여러 크기 PNG 를 묶어 직접 만든다
import { packIco } from "@/lib/image";

export type OutputFormat = "png" | "jpeg" | "webp" | "ico";

export const ICO_SIZES = [16, 32, 48, 64, 128, 256];

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("변환하지 못했어요.."))), type, quality));
}

function draw(image: ImageBitmap, width: number, height: number, background?: string, box?: number) {
  const canvas = document.createElement("canvas");
  canvas.width = box ?? width;
  canvas.height = box ?? height;
  const ctx = canvas.getContext("2d")!;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingQuality = "high";
  // box: 정사각형 안에 비율 유지해 가운데 (ICO)
  const x = box ? (box - width) / 2 : 0;
  const y = box ? (box - height) / 2 : 0;
  ctx.drawImage(image, x, y, width, height);
  return canvas;
}

async function toIco(image: ImageBitmap) {
  const sizes = ICO_SIZES.filter((s) => s <= Math.max(image.width, image.height, 16));
  const pngs = await Promise.all(
    sizes.map(async (size) => {
      const scale = Math.min(size / image.width, size / image.height);
      const blob = await toBlob(draw(image, Math.round(image.width * scale), Math.round(image.height * scale), undefined, size), "image/png");
      return { size, png: new Uint8Array(await blob.arrayBuffer()) };
    }),
  );
  return packIco(pngs);
}

export async function convertImage(image: ImageBitmap, format: OutputFormat, quality: number, width: number) {
  if (format === "ico") return toIco(image);
  const height = Math.max(1, Math.round((image.height * width) / image.width));
  // JPG 는 투명을 지원하지 않아 흰 배경
  return toBlob(draw(image, width, height, format === "jpeg" ? "#ffffff" : undefined), `image/${format}`, quality);
}

// ── 회전·뒤집기·자르기 ──
export type Turn = 0 | 90 | 180 | 270;

export interface Orientation {
  turn: Turn;
  flipX: boolean;
  flipY: boolean;
}

/** 원본(회전 뒤) 이미지 기준 비율 0~1 */
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const NO_TURN: Orientation = { turn: 0, flipX: false, flipY: false };

export async function orient(image: ImageBitmap, { turn, flipX, flipY }: Orientation) {
  const sideways = turn === 90 || turn === 270;
  const canvas = document.createElement("canvas");
  canvas.width = sideways ? image.height : image.width;
  canvas.height = sideways ? image.width : image.height;
  const ctx = canvas.getContext("2d")!;
  // 뒤집기는 회전한 뒤 화면 기준 (scale → rotate 순서로 적용)
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  return createImageBitmap(canvas);
}

// 비율 → 픽셀 사각형 (최소 1px)
export function cropPixels(image: { width: number; height: number }, crop: Crop) {
  const x = Math.round(crop.x * image.width);
  const y = Math.round(crop.y * image.height);
  return {
    x,
    y,
    w: Math.max(1, Math.min(image.width - x, Math.round(crop.w * image.width))),
    h: Math.max(1, Math.min(image.height - y, Math.round(crop.h * image.height))),
  };
}
