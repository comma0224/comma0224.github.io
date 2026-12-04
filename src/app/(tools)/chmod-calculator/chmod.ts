// chmod 값 — [소유자, 그룹, 그 외, 특수(setuid 4·setgid 2·sticky 1)] 자리마다 0~7

export type Mode = [number, number, number, number];

export const PRESETS: [string, string][] = [
  ["644", "일반 파일"],
  ["755", "실행 파일·폴더"],
  ["600", "비밀 파일(.env·키)"],
  ["700", "나만 쓰는 폴더"],
  ["400", "SSH 키"],
  ["775", "그룹이 함께 쓰는 폴더"],
  ["1777", "/tmp 같은 공용 폴더"],
];

/** 특수 권한이 없으면 3자리, 있으면 4자리(4755) */
export const toOctal = ([u, g, o, s]: Mode) => (s ? `${s}${u}${g}${o}` : `${u}${g}${o}`);

/** ls -l 표기 — 실행 자리에 setuid·setgid 는 s(실행 없으면 S), sticky 는 t(T) */
export const toSymbolic = (mode: Mode) =>
  [0, 1, 2]
    .map((i) => {
      const n = mode[i];
      const sp = "sst"[i];
      const x = mode[3] & (4 >> i) ? (n & 1 ? sp : sp.toUpperCase()) : n & 1 ? "x" : "-";
      return (n & 4 ? "r" : "-") + (n & 2 ? "w" : "-") + x;
    })
    .join("");

export function parseOctal(value: string): Mode | null {
  if (!/^[0-7]{3,4}$/.test(value)) return null;
  const d = value.split("").map(Number);
  const [s, u, g, o] = d.length === 3 ? [0, ...d] : d;
  return [u, g, o, s];
}

export function parseSymbolic(value: string): Mode | null {
  if (!/^[r-][w-][xsS-][r-][w-][xsS-][r-][w-][xtT-]$/.test(value)) return null;
  const mode: Mode = [0, 0, 0, 0];
  for (let i = 0; i < 3; i++) {
    const [r, w, x] = value.slice(i * 3, i * 3 + 3);
    mode[i] = (r === "r" ? 4 : 0) | (w === "w" ? 2 : 0) | (/[xst]/.test(x) ? 1 : 0);
    if (/[sStT]/.test(x)) mode[3] |= 4 >> i;
  }
  return mode;
}
