// 색 계산 — '#rrggbb' 끼리

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** 상대 밝기(WCAG) 0~1 */
export function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 대비 1~21 — 글자는 4.5 이상, 큰 글자·무늬는 3 이상이면 잘 읽힌다 */
export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const isLighter = (a: string, b: string) => luminance(a) > luminance(b);

// ── 색 형식 변환 — 입력은 HEX·rgb()·hsl()·"r, g, b", 출력은 HEX·RGB·HSL·HSV·CMYK·OKLCH ──

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const round = (v: number, digits = 0) => Number(v.toFixed(digits));

function hslToRgb(h: number, s: number, l: number) {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255));
}

// "50%" → 0.5, "0.5" → 0.5 (알파)
const alpha = (t?: string) => (t === undefined ? 1 : clamp(t.endsWith("%") ? parseFloat(t) / 100 : parseFloat(t), 0, 1));

export function parseColor(input: string): Rgba | null {
  const text = input.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (hex) {
    let h = hex[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? round(n(6) / 255, 3) : 1 };
  }
  const fn = /^(rgba?|hsla?)?\(?\s*([^)]*?)\s*\)?$/.exec(text);
  if (!fn) return null;
  const parts = fn[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const nums = parts.slice(0, 3).map((p) => parseFloat(p));
  if (nums.some(Number.isNaN)) return null;
  const a = alpha(parts[3]);
  if (Number.isNaN(a)) return null;
  if (fn[1]?.startsWith("hsl")) {
    const [r, g, b] = hslToRgb(((nums[0] % 360) + 360) % 360, clamp(nums[1], 0, 100) / 100, clamp(nums[2], 0, 100) / 100);
    return { r, g, b, a };
  }
  const [r, g, b] = parts.slice(0, 3).map((p, i) => Math.round(clamp(p.endsWith("%") ? (parseFloat(p) / 100) * 255 : nums[i], 0, 255)));
  return { r, g, b, a };
}

const hex2 = (v: number) => (Math.round(v) | 0x100).toString(16).slice(1);

export const toHex6 = ({ r, g, b }: Pick<Rgba, "r" | "g" | "b">) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;

function toHsl({ r, g, b }: Rgba) {
  const [rr, gg, bb] = [r, g, b].map((v) => v / 255);
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h: hue(rr, gg, bb, max, d), s: s * 100, l: l * 100 };
}

function hue(r: number, g: number, b: number, max: number, d: number) {
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function toHsv({ r, g, b }: Rgba) {
  const [rr, gg, bb] = [r, g, b].map((v) => v / 255);
  const max = Math.max(rr, gg, bb);
  const d = max - Math.min(rr, gg, bb);
  return { h: hue(rr, gg, bb, max, d), s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

function toCmyk({ r, g, b }: Rgba) {
  const [rr, gg, bb] = [r, g, b].map((v) => v / 255);
  const k = 1 - Math.max(rr, gg, bb);
  if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
  return { c: ((1 - rr - k) / (1 - k)) * 100, m: ((1 - gg - k) / (1 - k)) * 100, y: ((1 - bb - k) / (1 - k)) * 100, k: k * 100 };
}

// sRGB → OKLab → OKLCH (Björn Ottosson)
function toOklch({ r, g, b }: Rgba) {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + B * B);
  const H = C < 0.0001 ? 0 : ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  return { l: L * 100, c: C, h: H };
}

export function formats(color: Rgba) {
  const a = color.a < 1 ? color.a : null;
  const hsl = toHsl(color);
  const hsv = toHsv(color);
  const cmyk = toCmyk(color);
  const ok = toOklch(color);
  const p = (v: number) => `${round(v)}%`;
  return [
    { label: "HEX", value: (toHex6(color) + (a === null ? "" : hex2(a * 255))).toUpperCase() },
    { label: "RGB", value: a === null ? `rgb(${color.r}, ${color.g}, ${color.b})` : `rgba(${color.r}, ${color.g}, ${color.b}, ${a})` },
    { label: "HSL", value: a === null ? `hsl(${round(hsl.h)}, ${p(hsl.s)}, ${p(hsl.l)})` : `hsla(${round(hsl.h)}, ${p(hsl.s)}, ${p(hsl.l)}, ${a})` },
    { label: "HSV", value: `hsv(${round(hsv.h)}, ${p(hsv.s)}, ${p(hsv.v)})` },
    { label: "CMYK", value: `cmyk(${p(cmyk.c)}, ${p(cmyk.m)}, ${p(cmyk.y)}, ${p(cmyk.k)})` },
    { label: "OKLCH", value: `oklch(${round(ok.l, 1)}% ${round(ok.c, 3)} ${round(ok.h, 1)}${a === null ? "" : ` / ${a}`})` },
  ];
}
