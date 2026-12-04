import { md5, md5Async, Md5 } from "@/lib/md5";

// 해시·HMAC — 다섯 방식을 한꺼번에 계산한다(받은 해시가 어느 방식인지 몰라도 비교 칸 하나로 찾게)
export const ALGORITHMS = ["SHA-256", "SHA-512", "SHA-384", "SHA-1", "MD5"] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

// HMAC-MD5(RFC 2104) — Web Crypto 에 MD5 가 없어 직접
async function hmacMd5(data: Uint8Array, key: string, signal: AbortSignal) {
  let k = new TextEncoder().encode(key);
  if (k.length > 64) k = md5(k);
  const pad = (byte: number) => Uint8Array.from({ length: 64 }, (_, i) => (k[i] ?? 0) ^ byte);
  const inner = await md5Async(data, signal, new Md5().update(pad(0x36)));
  return new Md5().update(pad(0x5c)).update(inner).digest();
}

/** key 가 있으면 HMAC */
export async function digest(algorithm: Algorithm, data: Uint8Array<ArrayBuffer>, key: string, signal: AbortSignal): Promise<Uint8Array> {
  if (algorithm === "MD5") return key ? hmacMd5(data, key, signal) : md5Async(data, signal);
  if (!key) return new Uint8Array(await crypto.subtle.digest(algorithm, data));
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: algorithm }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

/** 비교 칸 값 — 16진수(공백·콜론 무시, 대소문자 무시)나 Base64 */
export const normalizeHex = (s: string) => s.replace(/[\s:]/g, "").toLowerCase();
