// 픽셀 연산 — 라이브러리 없이 직접. RGBA 버퍼(Uint8ClampedArray)를 제자리에서 바꾼다
import type { Adjust, FilterName, Rect } from "./ops";

type Pixels = Uint8ClampedArray;

const clamp255 = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** 밝기·대비·채도·색온도 — 한 번의 순회로 */
export function adjustColors(d: Pixels, { brightness, contrast, saturation, temperature }: Adjust) {
  if (!brightness && !contrast && !saturation && !temperature) return;
  const add = (brightness / 100) * 128;
  // 대비: -100 → 0.25배(거의 회색), 0 → 1배, 100 → 3배
  const c = contrast >= 0 ? 1 + (contrast / 100) * 2 : 1 + (contrast / 100) * 0.75;
  const s = 1 + saturation / 100;
  const warm = (temperature / 100) * 40;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    if (add) {
      r += add;
      g += add;
      b += add;
    }
    if (c !== 1) {
      r = (r - 128) * c + 128;
      g = (g - 128) * c + 128;
      b = (b - 128) * c + 128;
    }
    if (s !== 1) {
      const l = r * 0.299 + g * 0.587 + b * 0.114;
      r = l + (r - l) * s;
      g = l + (g - l) * s;
      b = l + (b - l) * s;
    }
    if (warm) {
      r += warm;
      b -= warm;
    }
    d[i] = clamp255(r);
    d[i + 1] = clamp255(g);
    d[i + 2] = clamp255(b);
  }
}

export function applyFilter(d: Pixels, name: FilterName) {
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (name === "gray") {
      const l = r * 0.299 + g * 0.587 + b * 0.114;
      d[i] = d[i + 1] = d[i + 2] = l;
    } else if (name === "sepia") {
      d[i] = clamp255(r * 0.393 + g * 0.769 + b * 0.189);
      d[i + 1] = clamp255(r * 0.349 + g * 0.686 + b * 0.168);
      d[i + 2] = clamp255(r * 0.272 + g * 0.534 + b * 0.131);
    } else {
      d[i] = 255 - r;
      d[i + 1] = 255 - g;
      d[i + 2] = 255 - b;
    }
  }
}

/** 상자 흐림(가로·세로 따로, 두 번 돌리면 가우시안에 가깝다). 알파도 같이 — 투명 경계가 어색해지지 않게 */
export function boxBlur(d: Pixels, w: number, h: number, radius: number) {
  const r = Math.round(radius);
  if (r < 1) return;
  const tmp = new Float32Array(d.length);
  for (let pass = 0; pass < 2; pass++) {
    blurAxis(d, tmp, w, h, r, true);
    blurAxis(tmp, d, w, h, r, false);
  }
}

// src → dst 로 한 축 흐림 (누적합으로 반지름과 상관없이 픽셀당 상수 시간)
function blurAxis(src: Pixels | Float32Array, dst: Pixels | Float32Array, w: number, h: number, r: number, horizontal: boolean) {
  const lines = horizontal ? h : w;
  const len = horizontal ? w : h;
  const step = horizontal ? 4 : w * 4;
  const lineStep = horizontal ? w * 4 : 4;
  const span = 2 * r + 1;
  for (let line = 0; line < lines; line++) {
    const base = line * lineStep;
    for (let ch = 0; ch < 4; ch++) {
      let sum = 0;
      // 창 초기값: 가장자리는 끝 픽셀을 반복
      for (let k = -r; k <= r; k++) sum += src[base + Math.min(len - 1, Math.max(0, k)) * step + ch];
      for (let i = 0; i < len; i++) {
        dst[base + i * step + ch] = sum / span;
        const out = Math.max(0, i - r);
        const inn = Math.min(len - 1, i + r + 1);
        sum += src[base + inn * step + ch] - src[base + out * step + ch];
      }
    }
  }
}

/** 선명도 — 언샤프 마스크: 원본 + amount × (원본 − 흐림) */
export function sharpen(d: Pixels, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const blurred = new Uint8ClampedArray(d);
  boxBlur(blurred, w, h, 1);
  const k = amount / 100;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = clamp255(d[i] + (d[i] - blurred[i]) * k);
    d[i + 1] = clamp255(d[i + 1] + (d[i + 1] - blurred[i + 1]) * k);
    d[i + 2] = clamp255(d[i + 2] + (d[i + 2] - blurred[i + 2]) * k);
  }
}

const MAX_DIST = Math.sqrt(3 * 255 * 255);
const FEATHER = 8; // 경계는 이만큼(%) 반투명으로 부드럽게

/** 고른 색과 가까운 픽셀을 투명하게 (허용 범위 0~100) */
export function colorToAlpha(d: Pixels, rgb: [number, number, number], tolerance: number) {
  const [r, g, b] = rgb;
  const feather = Math.min(FEATHER, tolerance);
  for (let i = 0; i < d.length; i += 4) {
    const dist = (Math.sqrt((d[i] - r) ** 2 + (d[i + 1] - g) ** 2 + (d[i + 2] - b) ** 2) / MAX_DIST) * 100;
    if (dist <= tolerance) d[i + 3] = 0;
    else if (dist < tolerance + feather) d[i + 3] = Math.round((d[i + 3] * (dist - tolerance)) / feather);
  }
}

/** 알파 마스크(픽셀마다 0~255) 곱하기 */
export function multiplyAlpha(d: Pixels, alpha: ArrayLike<number>) {
  for (let i = 0, p = 0; p < d.length; i++, p += 4) d[p + 3] = (d[p + 3] * alpha[i]) / 255;
}

/** 사각형 안을 block 칸 평균색으로 (모자이크) */
export function mosaic(d: Pixels, w: number, h: number, rect: Rect, block: number) {
  const bs = Math.max(1, Math.round(block));
  const x0 = Math.max(0, Math.round(rect.x)), y0 = Math.max(0, Math.round(rect.y));
  const x1 = Math.min(w, Math.round(rect.x + rect.w)), y1 = Math.min(h, Math.round(rect.y + rect.h));
  for (let by = y0; by < y1; by += bs) {
    for (let bx = x0; bx < x1; bx += bs) {
      const ex = Math.min(x1, bx + bs), ey = Math.min(y1, by + bs);
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let y = by; y < ey; y++) {
        for (let x = bx; x < ex; x++) {
          const p = (y * w + x) * 4;
          r += d[p]; g += d[p + 1]; b += d[p + 2]; a += d[p + 3]; n++;
        }
      }
      r /= n; g /= n; b /= n; a /= n;
      for (let y = by; y < ey; y++) {
        for (let x = bx; x < ex; x++) {
          const p = (y * w + x) * 4;
          d[p] = r; d[p + 1] = g; d[p + 2] = b; d[p + 3] = a;
        }
      }
    }
  }
}

/** "#rrggbb" → [r, g, b] */
export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [255, 255, 255];
  const v = parseInt(m[1], 16);
  return [v >> 16, (v >> 8) & 255, v & 255];
}

/** 밝은 글자엔 검은 테두리, 어두운 글자엔 흰 테두리 */
export function outlineFor(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 > 140 ? "#000000" : "#ffffff";
}
