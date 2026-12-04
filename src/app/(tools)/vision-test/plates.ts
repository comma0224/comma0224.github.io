// 색각 검사 점 그림 — 이시하라 표와 같은 원리(가성 동색표)로 직접 만든 그림. 숫자 모양 안팎을 헷갈리는 색 무리로 칠함
// 화면 색·밝기에 따라 결과가 달라 참고용이다

type PlateKind = "control" | "redGreen" | "blueYellow";

export interface Plate {
  kind: PlateKind;
  digit: number;
}

// [숫자 색들, 바탕 색들] — 같은 밝기 언저리에서 색만 다름
const PALETTES: Record<PlateKind, [string[], string[]]> = {
  control: [
    ["#d9534f", "#c9302c", "#e06b67"],
    ["#9aa0a6", "#b0b5ba", "#868c92"],
  ],
  // 적록: 주황·빨강 계열 숫자 / 올리브·초록 계열 바탕 (적록 색각 이상이면 같은 색으로 보임)
  redGreen: [
    ["#e0904a", "#d27a3c", "#e8a35c", "#cf8445"],
    ["#9aa857", "#a8b562", "#8c9c4c", "#b2b86a"],
  ],
  // 청황: 보라·파랑 숫자 / 청록·회색 바탕
  blueYellow: [
    ["#8f86c9", "#9b92d2", "#8379bd"],
    ["#7fa6a8", "#8bb1b0", "#749b9e"],
  ],
};

export function makePlates(randomIndex: (n: number) => number): Plate[] {
  const digit = () => 2 + randomIndex(8); // 2~9
  const kinds: PlateKind[] = ["control", "redGreen", "redGreen", "redGreen", "redGreen", "redGreen", "blueYellow", "blueYellow"];
  return kinds.map((kind) => ({ kind, digit: digit() }));
}

// 점 그림 그리기 — 원 안에 크기가 다른 점을 겹치지 않게 뿌리고, 숫자 모양 안이면 숫자 색
export function drawPlate(canvas: HTMLCanvasElement, plate: Plate, seed: number) {
  const size = 360;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);

  // 숫자 모양
  const mask = document.createElement("canvas");
  mask.width = size;
  mask.height = size;
  const m = mask.getContext("2d", { willReadFrequently: true })!;
  m.fillStyle = "#000";
  m.font = `900 ${size * 0.7}px sans-serif`;
  m.textAlign = "center";
  m.textBaseline = "middle";
  m.fillText(String(plate.digit), size / 2, size / 2 + size * 0.03);
  const shape = m.getImageData(0, 0, size, size).data;
  const inside = (x: number, y: number) => shape[(Math.round(y) * size + Math.round(x)) * 4 + 3] > 128;

  // 같은 판은 같은 그림이 나오게 시드 난수
  let s = seed >>> 0 || 1;
  const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

  const [figure, ground] = PALETTES[plate.kind];
  const radius = size / 2 - 4;
  // 겹침 검사는 칸(14px)으로 나눠 주변 칸만 봄
  const CELL = 14;
  const grid = new Map<number, [number, number, number][]>();
  const keyOf = (cx: number, cy: number) => cy * 100 + cx;
  let count = 0;
  for (let tries = 0; tries < 30000 && count < 2600; tries++) {
    const r = 2 + rand() * 4.5;
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * (radius - r);
    const x = size / 2 + Math.cos(a) * d;
    const y = size / 2 + Math.sin(a) * d;
    const cx = Math.floor(x / CELL);
    const cy = Math.floor(y / CELL);
    let hit = false;
    for (let gy = cy - 1; gy <= cy + 1 && !hit; gy++) {
      for (let gx = cx - 1; gx <= cx + 1 && !hit; gx++) {
        hit = (grid.get(keyOf(gx, gy)) ?? []).some(([dx, dy, dr]) => (dx - x) ** 2 + (dy - y) ** 2 < (dr + r + 0.8) ** 2);
      }
    }
    if (hit) continue;
    const bucket = grid.get(keyOf(cx, cy));
    if (bucket) bucket.push([x, y, r]);
    else grid.set(keyOf(cx, cy), [[x, y, r]]);
    count++;
    const colors = inside(x, y) ? figure : ground;
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
