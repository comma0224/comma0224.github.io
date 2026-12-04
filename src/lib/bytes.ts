// 바이트 ↔ 글자 — 여러 도구가 같이 쓴다

const HEX = Array.from({ length: 256 }, (_, i) => (i < 16 ? "0" : "") + i.toString(16));

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => HEX[b]).join("");

export function toBase64(bytes: Uint8Array) {
  let binary = "";
  // 한 번에 다 넘기면 큰 자료에서 인자 수 한도를 넘는다 — 32KB 씩
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
