// UTF-8 글자 ↔ Base64. 되돌릴 땐 일반·URL-safe 를 모두 받고 공백·줄바꿈·data URL 앞부분은 무시한다

import { toBase64 } from "@/lib/bytes";

export function bytesToBase64(bytes: Uint8Array, urlSafe = false, omitPadding = false) {
  let out = toBase64(bytes);
  if (urlSafe) out = out.replace(/\+/g, "-").replace(/\//g, "_");
  if (omitPadding) out = out.replace(/=+$/, "");
  return out;
}

export const encodeText = (text: string, urlSafe: boolean, omitPadding: boolean) => bytesToBase64(new TextEncoder().encode(text), urlSafe, omitPadding);

export function decodeText(input: string) {
  const compact = input.trim().replace(/^data:[^,]*;base64,/i, "").replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(compact) || compact.length % 4 === 1) throw new Error("Base64 형식이 맞지 않아요..");
  const bytes = Uint8Array.from(atob(compact.padEnd(Math.ceil(compact.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("글자로 바꿀 수 없어요.. 그림 같은 파일 자료일 수 있어요");
  }
}
