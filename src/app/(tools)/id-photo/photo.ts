// 증명사진 규격·그리기 — 300dpi 기준 (1cm = 118.11px)

const DPI = 300;
const PX_PER_MM = DPI / 25.4;
export const mmToPx = (mm: number) => Math.round(mm * PX_PER_MM);

interface Spec {
  id: string;
  name: string;
  width: number; // mm
  height: number;
  note: string;
}

export const SPECS: Spec[] = [
  { id: "half", name: "반명함", width: 30, height: 40, note: "이력서·학생증" },
  { id: "passport", name: "여권·주민등록증", width: 35, height: 45, note: "여권·신분증·각종 시험" },
  { id: "card", name: "명함판", width: 50, height: 70, note: "자격증·경력서" },
  { id: "us-visa", name: "미국 비자", width: 51, height: 51, note: "2 × 2 인치" },
  { id: "jp-visa", name: "일본·중국 비자", width: 33, height: 48, note: "중국 비자 33 × 48 mm" },
];

// 인화지 — 4 × 6 인치(10.2 × 15.2 cm), 가로로 눕혀 배치
export const PRINT = { width: 152, height: 102, margin: 3, gap: 2 };

export interface Crop {
  zoom: number; // 1 = 사진이 틀을 꽉 채움
  x: number; // 가운데에서 옮긴 비율 (-0.5 ~ 0.5, 틀 크기 기준)
  y: number;
}

// 틀(w×h)에 사진을 덮어 그리기
export function drawCrop(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, w: number, h: number, crop: Crop) {
  const scale = Math.max(w / image.width, h / image.height) * crop.zoom;
  const dw = image.width * scale;
  const dh = image.height * scale;
  ctx.drawImage(image, (w - dw) / 2 + crop.x * w, (h - dh) / 2 + crop.y * h, dw, dh);
}

// 옮긴 만큼이 틀 밖으로 빈 곳을 만들지 않게
export function clampCrop(crop: Crop, imageW: number, imageH: number, w: number, h: number): Crop {
  const scale = Math.max(w / imageW, h / imageH) * crop.zoom;
  const maxX = Math.max(0, (imageW * scale - w) / 2 / w);
  const maxY = Math.max(0, (imageH * scale - h) / 2 / h);
  return { zoom: crop.zoom, x: Math.min(maxX, Math.max(-maxX, crop.x)), y: Math.min(maxY, Math.max(-maxY, crop.y)) };
}

// 인화지 한 장에 몇 장 들어가는지 (가로 × 세로)
export function printGrid(spec: Spec) {
  const usableW = PRINT.width - PRINT.margin * 2;
  const usableH = PRINT.height - PRINT.margin * 2;
  const cols = Math.floor((usableW + PRINT.gap) / (spec.width + PRINT.gap));
  const rows = Math.floor((usableH + PRINT.gap) / (spec.height + PRINT.gap));
  return { cols, rows };
}

// JPG 머리(JFIF)에 300dpi 를 적음 — 브라우저는 72dpi 로 저장해 문서·인화에서 크기가 커짐
export async function withDpi(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const jfif = bytes[2] === 0xff && bytes[3] === 0xe0 && String.fromCharCode(...bytes.slice(6, 10)) === "JFIF";
  if (!jfif) return blob;
  const view = new DataView(bytes.buffer);
  view.setUint8(13, 1); // 단위: 인치당 점
  view.setUint16(14, DPI);
  view.setUint16(16, DPI);
  return new Blob([bytes], { type: blob.type });
}
