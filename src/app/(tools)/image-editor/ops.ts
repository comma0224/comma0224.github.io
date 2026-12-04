// 이미지 편집기 — 작업(op) 종류와 좌표 규칙. 원본은 건드리지 않고 작업 목록을 차례로 적용해 그린다(비파괴).
// 좌표는 "그 단계 직전 이미지"의 픽셀 기준. 자르기·회전·뒤집기·크기는 이후 단계의 좌표 기준을 바꾸므로(geometry)
// 마지막 단계일 때만 뺄 수 있고 눈 아이콘(끄기)도 없다. 글자의 위치·크기만 비율(0~1, 짧은 변 %)이라 어디서든 안전하다

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Adjust {
  brightness: number; // -100 ~ 100
  contrast: number; // -100 ~ 100
  saturation: number; // -100 ~ 100
  temperature: number; // -100(차갑게) ~ 100(따뜻하게)
  sharpen: number; // 0 ~ 100
  blur: number; // 0 ~ 20 (px)
}

export const NO_ADJUST: Adjust = { brightness: 0, contrast: 0, saturation: 0, temperature: 0, sharpen: 0, blur: 0 };

export type FilterName = "gray" | "sepia" | "invert";

export type Op =
  | { kind: "crop"; rect: Rect }
  | { kind: "rotate"; turn: 90 | 180 | 270 }
  | { kind: "flip"; axis: "x" | "y" }
  | { kind: "resize"; w: number; h: number }
  | ({ kind: "adjust" } & Adjust)
  | { kind: "filter"; name: FilterName }
  /** 고른 색과 가까운 픽셀을 투명하게 */
  | { kind: "transparent"; color: string; tolerance: number }
  /** 배경 제거 결과 마스크(알파, 작업물의 masks 에 PNG 로 저장) — background 가 있으면 그 색을 아래에 깐다 */
  | { kind: "mask"; maskId: string; background: string | null }
  | { kind: "cover"; mode: "mosaic" | "black"; block: number; rect: Rect }
  /** 선택 영역을 투명하게 지움 */
  | { kind: "erase"; rect: Rect }
  | { kind: "text"; text: string; x: number; y: number; size: number; color: string; outline: boolean }
  /** 펜 한 획 — [x0, y0, x1, y1, …] */
  | { kind: "pen"; points: number[]; color: string; width: number }
  | { kind: "shape"; shape: "rect" | "arrow"; x1: number; y1: number; x2: number; y2: number; color: string; width: number };

type OpKind = Op["kind"];

export interface Step {
  id: string;
  /** 눈 아이콘으로 끈 단계는 건너뛴다 */
  on: boolean;
  op: Op;
}

const GEOMETRY: ReadonlySet<OpKind> = new Set(["crop", "rotate", "flip", "resize"]);
export const isGeometry = (op: Op) => GEOMETRY.has(op.kind);

const FILTER_LABEL: Record<FilterName, string> = { gray: "흑백", sepia: "세피아", invert: "반전" };

/** 작업 목록 한 줄에 보여 줄 짧은 설명 */
export function describe(op: Op): string {
  switch (op.kind) {
    case "crop": return `자르기 ${Math.round(op.rect.w)}×${Math.round(op.rect.h)}`;
    case "rotate": return `회전 ${op.turn}°`;
    case "flip": return op.axis === "x" ? "좌우 뒤집기" : "상하 뒤집기";
    case "resize": return `크기 ${op.w}×${op.h}`;
    case "adjust": {
      const parts = (["brightness", "contrast", "saturation", "temperature", "sharpen", "blur"] as const)
        .filter((k) => op[k] !== 0)
        .map((k) => `${ADJUST_LABEL[k]} ${op[k] > 0 && k !== "blur" && k !== "sharpen" ? "+" : ""}${op[k]}`);
      return parts.length ? `보정 ${parts.join(" · ")}` : "보정";
    }
    case "filter": return `필터 ${FILTER_LABEL[op.name]}`;
    case "transparent": return `배경색 투명 ${op.color} ±${op.tolerance}`;
    case "mask": return op.background ? `배경 제거 → ${op.background}` : "배경 제거";
    case "cover": return op.mode === "mosaic" ? `모자이크 ${op.block}px` : "검게 칠하기";
    case "erase": return `지우기 ${Math.round(op.rect.w)}×${Math.round(op.rect.h)}`;
    case "text": return `글자 "${op.text.split("\n")[0].slice(0, 12)}${op.text.length > 12 ? "…" : ""}"`;
    case "pen": return "펜";
    case "shape": return op.shape === "rect" ? "사각형" : "화살표";
  }
}

export const ADJUST_LABEL: Record<keyof Adjust, string> = {
  brightness: "밝기", contrast: "대비", saturation: "채도", temperature: "색온도", sharpen: "선명도", blur: "흐림",
};

/** 켜진 단계만 차례로 적용했을 때의 크기 */
export function sizeAfter(width: number, height: number, steps: Step[]) {
  let w = width;
  let h = height;
  for (const { on, op } of steps) {
    if (!on) continue;
    if (op.kind === "crop") {
      w = Math.max(1, Math.round(op.rect.w));
      h = Math.max(1, Math.round(op.rect.h));
    } else if (op.kind === "rotate" && op.turn !== 180) [w, h] = [h, w];
    else if (op.kind === "resize") {
      w = op.w;
      h = op.h;
    }
  }
  return { w, h };
}

/** 미리보기용 — 긴 변이 maxSide 가 되도록 전체 좌표를 s 배 (글자는 비율이라 그대로) */
export function scaleOp(op: Op, s: number): Op {
  const r = (v: number) => v * s;
  const rect = (q: Rect): Rect => ({ x: r(q.x), y: r(q.y), w: r(q.w), h: r(q.h) });
  switch (op.kind) {
    case "crop": return { ...op, rect: rect(op.rect) };
    case "resize": return { ...op, w: Math.max(1, Math.round(r(op.w))), h: Math.max(1, Math.round(r(op.h))) };
    case "adjust": return { ...op, blur: op.blur * s };
    case "cover": return { ...op, rect: rect(op.rect), block: Math.max(1, op.block * s) };
    case "erase": return { ...op, rect: rect(op.rect) };
    case "pen": return { ...op, points: op.points.map(r), width: op.width * s };
    case "shape": return { ...op, x1: r(op.x1), y1: r(op.y1), x2: r(op.x2), y2: r(op.y2), width: op.width * s };
    default: return op;
  }
}

export const newId = () => crypto.randomUUID();

export function clampRect(rect: Rect, width: number, height: number): Rect {
  const w = Math.min(rect.w, width);
  const h = Math.min(rect.h, height);
  return { x: Math.min(Math.max(0, rect.x), width - w), y: Math.min(Math.max(0, rect.y), height - h), w, h };
}
