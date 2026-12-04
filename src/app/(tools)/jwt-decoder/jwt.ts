// JWT 읽기·HS 서명 확인·만들기 — 모두 브라우저 안에서(토큰이 밖으로 나가지 않는다)
import { toBase64 } from "@/lib/bytes";
import { dateTime } from "@/lib/format";

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signingInput: string; // header.payload — 서명 대상
  signature: string;
}

function fromBase64Url(v: string) {
  const b64 = v.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
}
const toBase64Url = (bytes: Uint8Array) => toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const jsonPart = (v: unknown) => toBase64Url(new TextEncoder().encode(JSON.stringify(v)));

function decodePart(v: string, name: string) {
  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromBase64Url(v)));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error();
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error(`${name} 를 읽지 못했어요.. JSON 이 아니거나 Base64URL 형식이 아니에요`);
  }
}

export function decodeJwt(input: string): DecodedJwt {
  const parts = input.trim().replace(/^Bearer\s+/i, "").split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1]) throw new Error("JWT 형식이 아니에요.. 점(.)으로 나뉜 세 부분이어야 해요");
  return { header: decodePart(parts[0], "Header"), payload: decodePart(parts[1], "Payload"), signingInput: `${parts[0]}.${parts[1]}`, signature: parts[2] };
}

const HMAC: Record<string, string> = { HS256: "SHA-256", HS384: "SHA-384", HS512: "SHA-512" };
export const HMAC_ALGS = ["HS256", "HS384", "HS512"] as const;
export const isHmac = (alg: unknown) => typeof alg === "string" && alg in HMAC;

const hmacKey = (secret: string, alg: string, use: KeyUsage) => crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: HMAC[alg] }, false, [use]);

export async function verifyHmac(jwt: DecodedJwt, secret: string) {
  const key = await hmacKey(secret, jwt.header.alg as string, "verify");
  return crypto.subtle.verify("HMAC", key, fromBase64Url(jwt.signature), new TextEncoder().encode(jwt.signingInput));
}

export async function signHmac(alg: string, payload: Record<string, unknown>, secret: string) {
  const input = `${jsonPart({ alg, typ: "JWT" })}.${jsonPart(payload)}`;
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(secret, alg, "sign"), new TextEncoder().encode(input)));
  return `${input}.${toBase64Url(sig)}`;
}

export const CLAIM_LABELS: Record<string, string> = { iss: "발급자", sub: "주체", aud: "대상", exp: "만료", nbf: "사용 시작", iat: "발급", jti: "토큰 ID" };
const TIME_CLAIMS = ["exp", "nbf", "iat"];

export function claimText(key: string, v: unknown) {
  if (TIME_CLAIMS.includes(key) && typeof v === "number") return `${dateTime(v * 1000)} (${v})`;
  return typeof v === "string" ? v : JSON.stringify(v);
}
