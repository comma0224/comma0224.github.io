// 단위 변환 — 기준 단위 대비 배수(factor). 온도처럼 배수로 안 되는 건 to/from 함수

export interface Unit {
  key: string;
  label: string;
  factor?: number;
  toBase?: (v: number) => number;
  fromBase?: (v: number) => number;
}

interface Category {
  key: string;
  label: string;
  units: Unit[];
  /** 처음 고를 단위 */
  defaultUnit: string;
}

const PYEONG = 400 / 121; // 1평 = 400/121 ㎡ (약 3.3058)

export const CATEGORIES: Category[] = [
  {
    key: "length", label: "길이", defaultUnit: "cm",
    units: [
      { key: "mm", label: "밀리미터 (mm)", factor: 0.001 },
      { key: "cm", label: "센티미터 (cm)", factor: 0.01 },
      { key: "m", label: "미터 (m)", factor: 1 },
      { key: "km", label: "킬로미터 (km)", factor: 1000 },
      { key: "in", label: "인치 (in)", factor: 0.0254 },
      { key: "ft", label: "피트 (ft)", factor: 0.3048 },
      { key: "yd", label: "야드 (yd)", factor: 0.9144 },
      { key: "mi", label: "마일 (mi)", factor: 1609.344 },
      { key: "ja", label: "자 (尺)", factor: 10 / 33 },
    ],
  },
  {
    key: "weight", label: "무게", defaultUnit: "kg",
    units: [
      { key: "mg", label: "밀리그램 (mg)", factor: 0.001 },
      { key: "g", label: "그램 (g)", factor: 1 },
      { key: "kg", label: "킬로그램 (kg)", factor: 1000 },
      { key: "t", label: "톤 (t)", factor: 1_000_000 },
      { key: "oz", label: "온스 (oz)", factor: 28.349523125 },
      { key: "lb", label: "파운드 (lb)", factor: 453.59237 },
      { key: "don", label: "돈", factor: 3.75 },
      { key: "geun", label: "근 (600g)", factor: 600 },
    ],
  },
  {
    key: "area", label: "넓이", defaultUnit: "pyeong",
    units: [
      { key: "cm2", label: "제곱센티미터 (㎠)", factor: 0.0001 },
      { key: "m2", label: "제곱미터 (㎡)", factor: 1 },
      { key: "pyeong", label: "평", factor: PYEONG },
      { key: "a", label: "아르 (a)", factor: 100 },
      { key: "ha", label: "헥타르 (ha)", factor: 10_000 },
      { key: "km2", label: "제곱킬로미터 (㎢)", factor: 1_000_000 },
      { key: "ft2", label: "제곱피트 (ft²)", factor: 0.09290304 },
      { key: "ac", label: "에이커 (ac)", factor: 4046.8564224 },
    ],
  },
  {
    key: "volume", label: "부피", defaultUnit: "l",
    units: [
      { key: "ml", label: "밀리리터 (mL)", factor: 0.001 },
      { key: "l", label: "리터 (L)", factor: 1 },
      { key: "m3", label: "세제곱미터 (㎥)", factor: 1000 },
      { key: "cup", label: "컵 (미국, 240mL)", factor: 0.24 },
      { key: "floz", label: "액량 온스 (미국 fl oz)", factor: 0.0295735295625 },
      { key: "gal", label: "갤런 (미국 gal)", factor: 3.785411784 },
    ],
  },
  {
    key: "temperature", label: "온도", defaultUnit: "c",
    units: [
      { key: "c", label: "섭씨 (℃)", factor: 1 },
      { key: "f", label: "화씨 (℉)", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { key: "k", label: "켈빈 (K)", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  {
    key: "speed", label: "속도", defaultUnit: "kmh",
    units: [
      { key: "ms", label: "초속 (m/s)", factor: 1 },
      { key: "kmh", label: "시속 (km/h)", factor: 1 / 3.6 },
      { key: "mph", label: "마일 시속 (mph)", factor: 0.44704 },
      { key: "kn", label: "노트 (kn)", factor: 1852 / 3600 },
    ],
  },
  {
    key: "data", label: "데이터", defaultUnit: "mb",
    units: [
      { key: "bit", label: "비트 (bit)", factor: 1 / 8 },
      { key: "b", label: "바이트 (B)", factor: 1 },
      { key: "kb", label: "킬로바이트 (KB)", factor: 1024 },
      { key: "mb", label: "메가바이트 (MB)", factor: 1024 ** 2 },
      { key: "gb", label: "기가바이트 (GB)", factor: 1024 ** 3 },
      { key: "tb", label: "테라바이트 (TB)", factor: 1024 ** 4 },
    ],
  },
];

const toBase = (u: Unit, v: number) => (u.toBase ? u.toBase(v) : v * (u.factor ?? 1));
const fromBase = (u: Unit, v: number) => (u.fromBase ? u.fromBase(v) : v / (u.factor ?? 1));

export function convert(value: number, from: Unit, to: Unit) {
  return fromBase(to, toBase(from, value));
}

const sig = new Intl.NumberFormat("ko-KR", { maximumSignificantDigits: 10 });

/** 유효 숫자 10자리 — 너무 크거나 작으면 지수 표기 */
export function formatValue(n: number) {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e15 || abs < 1e-6) return n.toExponential(6).replace(/\.?0+e/, "e");
  return sig.format(n);
}
