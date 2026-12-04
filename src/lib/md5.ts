// MD5 (RFC 1321) — Web Crypto 에 없어서 직접. 조각으로 나눠 넣을 수 있다(큰 파일).
// 쓰는 곳: hash(MD5·HMAC-MD5), htpasswd(apr1)
const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

export class Md5 {
  private state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  private buffer = new Uint8Array(64);
  private buffered = 0;
  private length = 0;

  // 64바이트 덩어리 하나 처리
  private block(view: DataView, offset: number) {
    let [a, b, c, d] = this.state;
    for (let i = 0; i < 64; i++) {
      let f: number, g: number;
      if (i < 16) { f = (b & c) | (~b & d); g = i; }
      else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; }
      else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const sum = (a + f + K[i] + view.getUint32(offset + g * 4, true)) >>> 0;
      const shift = S[(i >> 4) * 4 + (i % 4)];
      a = d;
      d = c;
      c = b;
      b = (b + ((sum << shift) | (sum >>> (32 - shift)))) >>> 0;
    }
    const s = this.state;
    s[0] = (s[0] + a) >>> 0; s[1] = (s[1] + b) >>> 0; s[2] = (s[2] + c) >>> 0; s[3] = (s[3] + d) >>> 0;
  }

  update(data: Uint8Array) {
    this.length += data.length;
    let at = 0;
    // 앞 조각에서 남은 바이트부터 채움
    if (this.buffered) {
      const take = Math.min(64 - this.buffered, data.length);
      this.buffer.set(data.subarray(0, take), this.buffered);
      this.buffered += take;
      at = take;
      if (this.buffered < 64) return this;
      this.block(new DataView(this.buffer.buffer), 0);
      this.buffered = 0;
    }
    // 원본을 복사하지 않고 바로 읽음
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (; at + 64 <= data.length; at += 64) this.block(view, at);
    this.buffer.set(data.subarray(at));
    this.buffered = data.length - at;
    return this;
  }

  digest() {
    const bits = this.length * 8;
    const tail = new Uint8Array(this.buffered < 56 ? 64 : 128);
    tail.set(this.buffer.subarray(0, this.buffered));
    tail[this.buffered] = 0x80;
    const view = new DataView(tail.buffer);
    view.setUint32(tail.length - 8, bits >>> 0, true);
    view.setUint32(tail.length - 4, Math.floor(bits / 2 ** 32), true);
    for (let offset = 0; offset < tail.length; offset += 64) this.block(view, offset);
    const out = new Uint8Array(16);
    const outView = new DataView(out.buffer);
    this.state.forEach((v, i) => outView.setUint32(i * 4, v, true));
    return out;
  }
}

export const md5 = (data: Uint8Array) => new Md5().update(data).digest();

// 큰 자료는 1MB 씩 나눠 계산하며 사이사이 화면에 차례를 넘김(화면이 멈추지 않게). signal 이 멈추면 중단
// hash 에 앞부분을 미리 넣어 넘길 수 있다(HMAC 안쪽 패드)
export async function md5Async(data: Uint8Array, signal?: AbortSignal, hash = new Md5()) {
  const CHUNK = 1024 * 1024;
  for (let at = 0; at < data.length; at += CHUNK) {
    if (at) await new Promise((resolve) => setTimeout(resolve, 0));
    if (signal?.aborted) throw new DOMException("aborted", "AbortError");
    hash.update(data.subarray(at, at + CHUNK));
  }
  return hash.digest();
}
