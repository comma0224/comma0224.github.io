export const ROW = 16;
export const PAGE = 4096;

// 파일 앞부분 서명(magic number) → 형식
const MAGIC: [string, number[]][] = [
  ["PNG 이미지", [0x89, 0x50, 0x4e, 0x47]],
  ["JPEG 이미지", [0xff, 0xd8, 0xff]],
  ["GIF 이미지", [0x47, 0x49, 0x46, 0x38]],
  ["WEBP·WAV (RIFF)", [0x52, 0x49, 0x46, 0x46]],
  ["PDF 문서", [0x25, 0x50, 0x44, 0x46]],
  ["ZIP (docx·xlsx·jar 포함)", [0x50, 0x4b, 0x03, 0x04]],
  ["GZIP 압축", [0x1f, 0x8b]],
  ["7-Zip 압축", [0x37, 0x7a, 0xbc, 0xaf]],
  ["RAR 압축", [0x52, 0x61, 0x72, 0x21]],
  ["Windows 실행 파일 (EXE·DLL)", [0x4d, 0x5a]],
  ["ELF 실행 파일", [0x7f, 0x45, 0x4c, 0x46]],
  ["Java class", [0xca, 0xfe, 0xba, 0xbe]],
  ["MP3 (ID3)", [0x49, 0x44, 0x33]],
  ["SQLite DB", [0x53, 0x51, 0x4c, 0x69, 0x74, 0x65]],
  ["UTF-8 글 (BOM)", [0xef, 0xbb, 0xbf]],
  ["UTF-16 LE 글 (BOM)", [0xff, 0xfe]],
  ["UTF-16 BE 글 (BOM)", [0xfe, 0xff]],
];

export function detect(head: Uint8Array) {
  if (!head.length) return "빈 파일";
  if (head.length >= 8 && head[4] === 0x66 && head[5] === 0x74 && head[6] === 0x79 && head[7] === 0x70) return "MP4·MOV (ftyp)";
  const hit = MAGIC.find(([, sig]) => sig.every((b, i) => head[i] === b));
  if (hit) return hit[0];
  // 제어 문자(0x00 등)가 있으면 바이너리
  if (head.some((b) => b < 9 || (b > 13 && b < 32 && b !== 27))) return "알 수 없음";
  try {
    // 끝에서 잘린 여러 바이트 글자는 stream 으로 넘긴다
    new TextDecoder("utf-8", { fatal: true }).decode(head, { stream: true });
    return "글(텍스트)";
  } catch {
    return "알 수 없음";
  }
}

export const hex = (n: number, w: number) => {
  const s = n.toString(16).toUpperCase();
  return "0".repeat(Math.max(0, w - s.length)) + s;
};

/** 주소 · 16바이트 · 글자 줄들 */
export function dump(bytes: Uint8Array, start: number) {
  const lines: string[] = [];
  for (let i = 0; i < bytes.length; i += ROW) {
    const row = bytes.subarray(i, i + ROW);
    const cells = Array.from({ length: ROW }, (_, j) => (j < row.length ? hex(row[j], 2) : "  "));
    const text = Array.from(row, (b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${hex(start + i, 8)}  ${cells.slice(0, 8).join(" ")}  ${cells.slice(8).join(" ")}  ${text}`);
  }
  return lines.join("\n");
}
