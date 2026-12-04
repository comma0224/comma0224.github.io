// 고전 암호 — 영문 알파벳만 바꾸고 나머지 글자(한글·숫자·기호)는 그대로 둠

// 알파벳 한 글자를 0~25 위치로 옮겨 바꾸기
function mapLetters(text: string, shiftAt: (index: number) => number) {
  let letter = 0; // 비즈네르 키는 알파벳에만 한 칸씩 씀
  return text.replace(/[a-z]/gi, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    const shifted = (ch.charCodeAt(0) - base + shiftAt(letter++)) % 26;
    return String.fromCharCode(base + (shifted + 26) % 26);
  });
}

export const caesar = (text: string, shift: number) => mapLetters(text, () => shift);

export const atbash = (text: string) => text.replace(/[a-z]/gi, (ch) => {
  const base = ch <= 'Z' ? 65 : 97;
  return String.fromCharCode(base + 25 - (ch.charCodeAt(0) - base));
});

export function vigenere(text: string, key: string, decode: boolean) {
  const shifts = [...key.toLowerCase().replace(/[^a-z]/g, '')].map((c) => c.charCodeAt(0) - 97);
  if (!shifts.length) throw new Error('키는 영문 알파벳으로 입력해 주세요..');
  return mapLetters(text, (i) => (decode ? -1 : 1) * shifts[i % shifts.length]);
}

// 글자 → UTF-8 바이트를 8자리 2진수로 (한글은 한 글자에 3바이트)
export const toBinary = (text: string) => [...new TextEncoder().encode(text)].map((b) => (b | 0x100).toString(2).slice(1)).join(' ');

export function fromBinary(text: string) {
  const bits = text.replace(/\s/g, '');
  if (/[^01]/.test(bits)) throw new Error('0 과 1 만 입력해 주세요..');
  if (bits.length % 8) throw new Error('8자리씩 끊어지지 않아요.. 빠진 숫자가 있는지 확인해 주세요.');
  const bytes = Uint8Array.from(bits.match(/.{8}/g)!, (b) => parseInt(b, 2));
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('글자로 바꿀 수 없는 2진수예요..');
  }
}

// AES-256-GCM — 비밀번호를 PBKDF2(SHA-256, 20만 번)로 키로 만들고 결과는 Base64(소금 16 + IV 12 + 암호문)
const AES_ITERATIONS = 200_000;
const toBase64 = (bytes: Uint8Array) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''));
const fromBase64 = (text: string) => Uint8Array.from(atob(text.replace(/\s+/g, '')), (c) => c.charCodeAt(0));

async function aesKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: AES_ITERATIONS, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function aesEncrypt(text: string, password: string) {
  if (!password) throw new Error('비밀번호를 넣어 주세요..');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(password, salt), new TextEncoder().encode(text)));
  const out = new Uint8Array(28 + data.length);
  out.set(salt);
  out.set(iv, 16);
  out.set(data, 28);
  return toBase64(out);
}

export async function aesDecrypt(text: string, password: string) {
  if (!password) throw new Error('비밀번호를 넣어 주세요..');
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    bytes = fromBase64(text);
  } catch {
    throw new Error('AES 로 암호화한 Base64 글이 아니에요..');
  }
  if (bytes.length < 29) throw new Error('AES 로 암호화한 Base64 글이 아니에요..');
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(16, 28) }, await aesKey(password, bytes.slice(0, 16)), bytes.slice(28));
    return new TextDecoder().decode(plain);
  } catch {
    throw new Error('풀지 못했어요.. 비밀번호가 다르거나 글이 바뀌었어요.');
  }
}
