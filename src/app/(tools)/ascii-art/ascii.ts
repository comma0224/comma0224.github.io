// 아스키 아트 — 글자: figlet 글꼴(고른 글꼴만 그때 불러온다, MIT) · 사진: 밝기를 문자로

export const FONTS = {
  Standard: () => import("figlet/fonts/Standard"),
  Big: () => import("figlet/fonts/Big"),
  Slant: () => import("figlet/fonts/Slant"),
  Small: () => import("figlet/fonts/Small"),
  Doom: () => import("figlet/fonts/Doom"),
  Banner3: () => import("figlet/fonts/Banner3"),
  Block: () => import("figlet/fonts/Block"),
  Shadow: () => import("figlet/fonts/Shadow"),
  "ANSI Shadow": () => import("figlet/fonts/ANSI Shadow"),
  Graffiti: () => import("figlet/fonts/Graffiti"),
  "3-D": () => import("figlet/fonts/3-D"),
  Ogre: () => import("figlet/fonts/Ogre"),
} as const;
export type FontName = keyof typeof FONTS;

const parsed = new Set<string>();

export async function renderText(text: string, font: FontName) {
  const { default: figlet } = await import("figlet");
  if (!parsed.has(font)) {
    figlet.parseFont(font, (await FONTS[font]()).default);
    parsed.add(font);
  }
  return figlet.textSync(text, { font });
}

// 어두운 → 밝은 차례(흰 바탕 기준 — 어두운 곳에 빽빽한 문자)
const RAMP = "@%#*+=-:. ";

// 사진 → 문자. 글자 칸은 세로가 가로의 2배쯤이라 세로 칸 수를 반으로
export function imageToAscii(bitmap: ImageBitmap, columns: number, invert: boolean) {
  const rows = Math.max(1, Math.round((bitmap.height / bitmap.width) * columns * 0.5));
  const canvas = new OffscreenCanvas(columns, rows);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, columns, rows);
  ctx.drawImage(bitmap, 0, 0, columns, rows);
  const { data } = ctx.getImageData(0, 0, columns, rows);
  const lines: string[] = [];
  for (let y = 0; y < rows; y++) {
    let line = "";
    for (let x = 0; x < columns; x++) {
      const i = (y * columns + x) * 4;
      const light = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
      const level = invert ? 1 - light : light;
      line += RAMP[Math.min(RAMP.length - 1, Math.floor(level * RAMP.length))];
    }
    lines.push(line.trimEnd());
  }
  return lines.join("\n");
}
