// 이미지 도구들이 같이 쓰는 것 — 파일 읽기(크기 검사)·캔버스·저장
import { download } from "@/lib/download";

export const MAX_IMAGE_BYTES = 30 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 25_000_000; // 2500만 화소(메모리 보호)

/** 투명한 곳을 보이게 하는 바둑판 바탕(Tailwind 클래스) */
export const CHECKER = "bg-[length:16px_16px] bg-[position:0_0,8px_8px] bg-[image:linear-gradient(45deg,#e5e7eb_25%,transparent_25%,transparent_75%,#e5e7eb_75%),linear-gradient(45deg,#e5e7eb_25%,transparent_25%,transparent_75%,#e5e7eb_75%)] bg-white";

/** 이미지 파일 → ImageBitmap. 이미지가 아니거나 너무 크면 사람이 읽는 문장으로 던진다 */
export async function loadImage(file: File, maxPixels = MAX_IMAGE_PIXELS): Promise<ImageBitmap> {
  if (!file.type.startsWith("image/")) throw new Error("이미지 파일만 쓸 수 있어요..");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("30MB 이하 이미지만 쓸 수 있어요..");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("이미지를 읽지 못했어요..");
  }
  if (bitmap.width * bitmap.height > maxPixels) {
    bitmap.close();
    throw new Error(`너무 큰 이미지예요.. ${Math.round(maxPixels / 10000)}만 화소 이하로 줄여 주세요`);
  }
  return bitmap;
}

/** 그림을 캔버스에 그려 픽셀까지 */
export function toCanvas(source: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, width, height);
  return { canvas, ctx };
}

/** 화면에 줄여 그린 캔버스를 누른 자리 → 원래 픽셀 좌표 */
export function canvasPoint(e: { clientX: number; clientY: number; currentTarget: Element }, width: number, height: number) {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(width - 1, Math.floor(((e.clientX - rect.left) / rect.width) * width))),
    y: Math.max(0, Math.min(height - 1, Math.floor(((e.clientY - rect.top) / rect.height) * height))),
  };
}

export function canvasBlob(canvas: HTMLCanvasElement | OffscreenCanvas, type = "image/png", quality?: number): Promise<Blob> {
  if (canvas instanceof HTMLCanvasElement) {
    return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("이미지를 만들지 못했어요.."))), type, quality));
  }
  return canvas.convertToBlob({ type, quality });
}

/** 파일 이름에서 확장자를 뺀 것 */
export const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || "image";

/** 고친 사진 저장 — 원본이 JPG 면 JPG(92%), 아니면 PNG. 이름은 '원본-suffix' */
export async function saveEdited(canvas: HTMLCanvasElement, source: { name: string; type: string }, suffix: string) {
  const jpeg = source.type === "image/jpeg";
  download(await canvasBlob(canvas, jpeg ? "image/jpeg" : "image/png", 0.92), `${baseName(source.name)}-${suffix}.${jpeg ? "jpg" : "png"}`);
}

/** 크기별 PNG 를 ICO 하나로 묶는다(이미지 변환기·파비콘 생성기) */
export function packIco(images: { size: number; png: Uint8Array }[]) {
  const header = new DataView(new ArrayBuffer(6 + images.length * 16));
  header.setUint16(2, 1, true);
  header.setUint16(4, images.length, true);
  let offset = header.byteLength;
  images.forEach(({ size, png }, i) => {
    const at = 6 + i * 16;
    header.setUint8(at, size % 256); // 256 은 0 으로 적는다
    header.setUint8(at + 1, size % 256);
    header.setUint16(at + 4, 1, true);
    header.setUint16(at + 6, 32, true);
    header.setUint32(at + 8, png.length, true);
    header.setUint32(at + 12, offset, true);
    offset += png.length;
  });
  return new Blob([header.buffer, ...images.map(({ png }) => png.slice().buffer)], { type: "image/x-icon" });
}

/** 캔버스 → PNG 바이트 */
export async function pngBytes(canvas: HTMLCanvasElement) {
  return new Uint8Array(await (await canvasBlob(canvas)).arrayBuffer());
}
