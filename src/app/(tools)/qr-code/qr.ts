// QR코드 그리기 — 점 모양·가운데 로고를 직접 그림 (모듈 배열은 qrcode 라이브러리)

import QRCode, { type QRCodeErrorCorrectionLevel } from "qrcode";

export type DotStyle = "square" | "rounded";

interface QrOptions {
  size: number;
  margin: number;
  level: QRCodeErrorCorrectionLevel;
  dark: string;
  light: string;
  style: DotStyle;
  /** 정사각형으로 줄인 로고 (data URL) */
  logo: string | null;
}

// 로고가 차지하는 폭 — QR 폭의 22% (오류 복원 "최고"면 30% 까지 가려져도 읽힘)
const LOGO_RATIO = 0.22;

const n = (v: number) => +v.toFixed(3);

// SVG 경로용 둥근 사각형 (r 이 폭의 절반이면 원)
function roundRect(x: number, y: number, w: number, h: number, r: number) {
  if (r <= 0) return `M${n(x)},${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`;
  return `M${n(x + r)},${n(y)}h${n(w - 2 * r)}a${n(r)},${n(r)} 0 0 1 ${n(r)},${n(r)}v${n(h - 2 * r)}a${n(r)},${n(r)} 0 0 1 ${n(-r)},${n(r)}h${n(-(w - 2 * r))}a${n(r)},${n(r)} 0 0 1 ${n(-r)},${n(-r)}v${n(-(h - 2 * r))}a${n(r)},${n(r)} 0 0 1 ${n(r)},${n(-r)}z`;
}

interface Layout {
  total: number;
  /** 무늬 경로 (모듈 단위, 여백 포함 좌표) */
  path: string;
  /** 사각 모양의 가로 줄 [x, y, 길이] — PNG 는 픽셀에 맞춰 그려 경계 실금을 없앰 */
  runs: [number, number, number][];
  /** 로고 자리 [x, y, 폭] (모듈 단위) */
  logoBox: [number, number, number] | null;
}

// 틀리면 Error (내용이 너무 김)
export function layout(content: string, o: Pick<QrOptions, "level" | "margin" | "style" | "logo">): Layout {
  const qr = QRCode.create(content, { errorCorrectionLevel: o.level });
  const count = qr.modules.size;
  const m = o.margin;
  const isEye = (r: number, c: number) => (r < 7 && c < 7) || (r < 7 && c >= count - 7) || (r >= count - 7 && c < 7);

  // 로고 자리 — 가운데, 홀수 칸
  let logoBox: Layout["logoBox"] = null;
  let hidden = (r: number, c: number) => (void r, void c, false);
  if (o.logo) {
    const size = Math.round(count * LOGO_RATIO) | 1;
    const start = (count - size) / 2;
    logoBox = [start + m, start + m, size];
    hidden = (r, c) => r >= start - 0.5 && r < start + size + 0.5 && c >= start - 0.5 && c < start + size + 0.5;
  }

  const parts: string[] = [];
  const runs: Layout["runs"] = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!qr.modules.get(r, c) || hidden(r, c)) continue;
      if (o.style === "rounded" && isEye(r, c)) continue;
      if (o.style === "square") {
        // 가로로 이어진 칸은 하나로 (경계에 실금이 생기지 않게)
        let len = 1;
        while (c + len < count && qr.modules.get(r, c + len) && !hidden(r, c + len)) len++;
        runs.push([c + m, r + m, len]);
        parts.push(`M${c + m},${r + m}h${len}v1h${-len}z`);
        c += len - 1;
      } else parts.push(roundRect(c + m + 0.05, r + m + 0.05, 0.9, 0.9, 0.3));
    }
  }
  // 둥근 모양은 위치 표시(모서리 큰 네모 3개)도 둥글게 — 완전한 원으로 만들면 못 읽는 스캐너가 있어 둥근 사각까지만
  if (o.style === "rounded") {
    for (const [r, c] of [[0, 0], [0, count - 7], [count - 7, 0]]) {
      parts.push(roundRect(c + m, r + m, 7, 7, 2), roundRect(c + m + 1, r + m + 1, 5, 5, 1), roundRect(c + m + 2, r + m + 2, 3, 3, 1));
    }
  }
  return { total: count + m * 2, path: parts.join(""), runs, logoBox };
}

export function toSvg(l: Layout, o: QrOptions) {
  const logo = l.logoBox ? `<image href="${o.logo}" x="${l.logoBox[0]}" y="${l.logoBox[1]}" width="${l.logoBox[2]}" height="${l.logoBox[2]}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${l.total} ${l.total}" width="${o.size}" height="${o.size}"${o.style === "square" ? ' shape-rendering="crispEdges"' : ""}><rect width="100%" height="100%" fill="${o.light}"/><path fill="${o.dark}" fill-rule="evenodd" d="${l.path}"/>${logo}</svg>`;
}

export async function toPng(l: Layout, o: QrOptions) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = o.size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = o.light;
  ctx.fillRect(0, 0, o.size, o.size);
  const scale = o.size / l.total;
  ctx.fillStyle = o.dark;
  if (o.style === "square") {
    const px = (v: number) => Math.round(v * scale);
    for (const [x, y, len] of l.runs) ctx.fillRect(px(x), px(y), px(x + len) - px(x), px(y + 1) - px(y));
  } else {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fill(new Path2D(l.path), "evenodd");
    ctx.restore();
  }
  if (l.logoBox && o.logo) {
    const img = new Image();
    img.src = o.logo;
    await img.decode();
    const [x, y, w] = l.logoBox;
    ctx.drawImage(img, x * scale, y * scale, w * scale, w * scale);
  }
  return canvas.toDataURL("image/png");
}

// 고른 이미지를 정사각형 256px PNG 로 (가운데 맞춤, 투명 유지) — SVG 에 넣어도 가볍게
export async function prepareLogo(file: File) {
  const bitmap = await createImageBitmap(file);
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const scale = Math.min(size / bitmap.width, size / bitmap.height);
  const w = bitmap.width * scale;
  const h = bitmap.height * scale;
  canvas.getContext("2d")!.drawImage(bitmap, (size - w) / 2, (size - h) / 2, w, h);
  bitmap.close();
  return canvas.toDataURL("image/png");
}
