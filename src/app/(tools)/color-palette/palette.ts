// 색 단계 팔레트 — 기준색의 색상(hue)을 유지하고 OKLCH 밝기를 50~950 단계로 나눔 (Tailwind 색 단계와 같은 이름)

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
// 단계별 밝기(L)와 채도 비율 — 밝은 끝·어두운 끝은 채도를 줄여야 탁하지 않음
const LIGHTNESS = [0.975, 0.935, 0.87, 0.8, 0.71, 0.62, 0.535, 0.455, 0.38, 0.31, 0.24];
const CHROMA = [0.15, 0.35, 0.6, 0.82, 0.95, 1, 1, 0.92, 0.8, 0.66, 0.5];

type Lch = [number, number, number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function hexToOklch(hex: string): Lch {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180) / Math.PI];
}

// sRGB 0~1 (범위 밖일 수 있음)
function oklchToRgb([L, C, H]: Lch) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLinear);
}

const inGamut = (rgb: number[]) => rgb.every((c) => c >= -0.0005 && c <= 1.0005);
const hex2 = (c: number) => (Math.round(Math.min(1, Math.max(0, c)) * 255) | 0x100).toString(16).slice(1);

// 화면에 못 내는 색이면 채도만 줄여 맞춤 (색상·밝기 유지)
function toHex([L, C, H]: Lch) {
  let lo = 0;
  let hi = C;
  if (!inGamut(oklchToRgb([L, C, H]))) {
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToRgb([L, mid, H]))) lo = mid;
      else hi = mid;
    }
  } else lo = C;
  return `#${oklchToRgb([L, lo, H]).map(hex2).join("")}`;
}

export interface Swatch {
  step: number;
  hex: string;
  base: boolean;
}

// keepBase: 기준색을 밝기가 가장 가까운 단계에 그대로 넣음
export function makePalette(hex: string, keepBase: boolean): Swatch[] {
  const [L, C, H] = hexToOklch(hex);
  const nearest = LIGHTNESS.reduce((best, l, i) => (Math.abs(l - L) < Math.abs(LIGHTNESS[best] - L) ? i : best), 0);
  // 회색에 가까우면 색상이 흔들리지 않게 채도 0
  const chroma = C < 0.01 ? 0 : C;
  return STEPS.map((step, i) => ({
    step,
    hex: keepBase && i === nearest ? hex.toLowerCase() : toHex([LIGHTNESS[i], chroma * CHROMA[i] * (1 / CHROMA[nearest]), H]),
    base: i === nearest,
  }));
}
