// htpasswd 줄 만들기·확인 — bcrypt($2y$)·apr1($apr1$, MD5)·SHA-1({SHA}), 모두 브라우저 안에서
import bcrypt from 'bcryptjs';
import { md5 } from '@/lib/md5';

export type HashType = 'bcrypt' | 'apr1' | 'sha1';

export const HASH_TYPES: { key: HashType; label: string }[] = [
  { key: 'bcrypt', label: 'bcrypt' },
  { key: 'apr1', label: 'MD5 (apr1)' },
  { key: 'sha1', label: 'SHA-1' },
];

const utf8 = (text: string) => new TextEncoder().encode(text);

const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

// ── apr1 — Apache 의 MD5 crypt (1000번 반복, 고유 base64 순서)
const ITOA64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function to64(value: number, count: number) {
  let out = '';
  for (let i = 0; i < count; i++) { out += ITOA64[value & 0x3f]; value >>= 6; }
  return out;
}

function apr1(password: string, salt: string) {
  const pw = utf8(password);
  const magic = utf8('$apr1$');
  const saltBytes = utf8(salt);
  const alt = md5(concat(pw, saltBytes, pw));
  const parts: Uint8Array[] = [pw, magic, saltBytes];
  for (let i = pw.length; i > 0; i -= 16) parts.push(alt.subarray(0, Math.min(16, i)));
  for (let i = pw.length; i; i >>= 1) parts.push(i & 1 ? new Uint8Array(1) : pw.subarray(0, 1));
  let final = md5(concat(...parts));
  for (let i = 0; i < 1000; i++) {
    const round: Uint8Array[] = [i & 1 ? pw : final];
    if (i % 3) round.push(saltBytes);
    if (i % 7) round.push(pw);
    round.push(i & 1 ? final : pw);
    final = md5(concat(...round));
  }
  const f = final;
  const hash =
    to64((f[0] << 16) | (f[6] << 8) | f[12], 4) +
    to64((f[1] << 16) | (f[7] << 8) | f[13], 4) +
    to64((f[2] << 16) | (f[8] << 8) | f[14], 4) +
    to64((f[3] << 16) | (f[9] << 8) | f[15], 4) +
    to64((f[4] << 16) | (f[10] << 8) | f[5], 4) +
    to64(f[11], 2);
  return `$apr1$${salt}$${hash}`;
}

function randomSalt(length: number) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ITOA64[b & 0x3f]).join('');
}

async function sha1(password: string) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', utf8(password)));
  return `{SHA}${btoa(String.fromCharCode(...digest))}`;
}

// 비밀번호 → 해시 (bcrypt 의 $2b$ 는 Apache 표기 $2y$ 로)
export async function hashPassword(password: string, type: HashType, cost: number) {
  if (type === 'apr1') return apr1(password, randomSalt(8));
  if (type === 'sha1') return sha1(password);
  const hash = await bcrypt.hash(password, cost);
  return hash.replace(/^\$2[ab]\$/, '$2y$');
}

function typeOf(hash: string): HashType | 'plain' | 'crypt' | null {
  if (/^\$2[aby]\$\d\d\$/.test(hash)) return 'bcrypt';
  if (hash.startsWith('$apr1$')) return 'apr1';
  if (hash.startsWith('{SHA}')) return 'sha1';
  if (hash.startsWith('{PLAIN}')) return 'plain';
  if (/^\$[156]\$/.test(hash) || /^[./0-9A-Za-z]{13}$/.test(hash)) return 'crypt';
  return null;
}

// htpasswd 한 줄(user:hash)이 비밀번호와 맞는지 — 확인할 수 없는 형식이면 null
export async function verifyLine(line: string, password: string): Promise<boolean | null> {
  const at = line.indexOf(':');
  const hash = (at < 0 ? line : line.slice(at + 1)).trim();
  switch (typeOf(hash)) {
    case 'bcrypt': return bcrypt.compare(password, hash.replace(/^\$2y\$/, '$2b$'));
    case 'apr1': return apr1(password, hash.split('$')[2]) === hash;
    case 'sha1': return (await sha1(password)) === hash;
    case 'plain': return hash.slice(7) === password;
    default: return null;
  }
}
