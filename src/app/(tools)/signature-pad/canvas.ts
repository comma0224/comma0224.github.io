// 캔버스 내부 해상도 (화면에서는 폭에 맞춰 줄여 보임)
export const W = 1200;
export const H = 480;
const PAD = 16;

export type Point = [number, number];

// 서명 잉크 색 — 저장 그림에 들어가는 색이라 화면 테마 토큰과 따로 둠
export const INKS = [
  { key: 'black', label: '검정', color: '#1f1f1f' },
  { key: 'blue', label: '파랑', color: '#1e3a8a' },
];

// 점 사이를 중간점 기준 곡선으로 이어 부드럽게
function stroke(ctx: CanvasRenderingContext2D, pts: Point[]) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  if (pts.length === 1) ctx.lineTo(pts[0][0] + 0.1, pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    ctx.quadraticCurveTo(x, y, (x + pts[i + 1][0]) / 2, (y + pts[i + 1][1]) / 2);
  }
  if (pts.length > 1) ctx.lineTo(...pts[pts.length - 1]);
  ctx.stroke();
}

export function paint(canvas: HTMLCanvasElement, strokes: Point[][], color: string, width: number) {
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  strokes.forEach((s) => stroke(ctx, s));
}

// 그린 부분만 남기고 잘라 냄
export function trimmed(canvas: HTMLCanvasElement, strokes: Point[][], width: number) {
  const xs = strokes.flat().map((p) => p[0]);
  const ys = strokes.flat().map((p) => p[1]);
  const m = width / 2 + PAD;
  const x = Math.max(0, Math.floor(Math.min(...xs) - m));
  const y = Math.max(0, Math.floor(Math.min(...ys) - m));
  const w = Math.min(W, Math.ceil(Math.max(...xs) + m)) - x;
  const h = Math.min(H, Math.ceil(Math.max(...ys) + m)) - y;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  (out.getContext('2d') as CanvasRenderingContext2D).drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return out;
}
