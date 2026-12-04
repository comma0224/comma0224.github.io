// TOTP(RFC 6238) — Base32 시크릿으로 30초마다 바뀌는 숫자 코드. Google OTP·Authy 와 같은 방식

export type Algorithm = 'SHA-1' | 'SHA-256' | 'SHA-512';

export interface TotpOptions {
  secret: string;
  digits: number;
  period: number;
  algorithm: Algorithm;
  issuer: string;
  account: string;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// Base32 → 바이트 (공백·= 무시, 대소문자 무관). 틀린 글자가 있으면 null
export function base32Decode(text: string) {
  const clean = text.replace(/[\s=-]/g, '').toUpperCase();
  if (!clean) return null;
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of clean) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) return null;
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

function base32Encode(bytes: Uint8Array) {
  let out = '';
  let bits = 0;
  let value = 0;
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

// 20바이트(160비트) 무작위 시크릿 — 많이 쓰는 길이
export const newSecret = () => base32Encode(crypto.getRandomValues(new Uint8Array(20)));

// step 번째 코드 — HMAC(시크릿, 8바이트 카운터) 의 동적 잘라내기
export async function totp(key: Uint8Array<ArrayBuffer>, step: number, digits: number, algorithm: Algorithm) {
  const counter = new Uint8Array(8);
  new DataView(counter.buffer).setBigUint64(0, BigInt(step));
  const hmacKey = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: algorithm }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', hmacKey, counter));
  const offset = mac[mac.length - 1] & 15;
  const bin = ((mac[offset] & 127) << 24) | (mac[offset + 1] << 16) | (mac[offset + 2] << 8) | mac[offset + 3];
  const code = String(bin % 10 ** digits);
  return '0'.repeat(digits - code.length) + code;
}

// otpauth://totp/발급자:계정?secret=…&issuer=…&digits=6&period=30&algorithm=SHA1
export function toUri(o: TotpOptions) {
  const account = encodeURIComponent(o.account || 'user');
  const label = o.issuer ? `${encodeURIComponent(o.issuer)}:${account}` : account;
  const q = new URLSearchParams({ secret: o.secret.replace(/[\s=-]/g, '').toUpperCase() });
  if (o.issuer) q.set('issuer', o.issuer);
  if (o.digits !== 6) q.set('digits', String(o.digits));
  if (o.period !== 30) q.set('period', String(o.period));
  if (o.algorithm !== 'SHA-1') q.set('algorithm', o.algorithm.replace('-', ''));
  return `otpauth://totp/${label}?${q}`;
}

// 붙여 넣은 otpauth 주소 → 설정. 아니면 null
export function parseUri(text: string): Partial<TotpOptions> | null {
  if (!/^otpauth:\/\/totp\//i.test(text.trim())) return null;
  try {
    const url = new URL(text.trim());
    const label = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    const [labelIssuer, account] = label.includes(':') ? label.split(/:(.*)/) : ['', label];
    const p = url.searchParams;
    const alg = (p.get('algorithm') ?? 'SHA1').toUpperCase().replace(/^SHA(\d)/, 'SHA-$1');
    return {
      secret: p.get('secret') ?? '',
      issuer: p.get('issuer') ?? labelIssuer,
      account: account.trim(),
      digits: Number(p.get('digits')) === 8 ? 8 : 6,
      period: Number(p.get('period')) || 30,
      algorithm: (['SHA-1', 'SHA-256', 'SHA-512'] as const).find((a) => a === alg) ?? 'SHA-1',
    };
  } catch {
    return null;
  }
}
