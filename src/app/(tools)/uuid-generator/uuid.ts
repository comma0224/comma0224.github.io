import { toHex } from "@/lib/bytes";

export type Version = "v4" | "v7";

const dashed = (hex: string) => hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");

/** v7(RFC 9562): 앞 48비트 = 밀리초 시각, 같은 밀리초 안에선 12비트 차례 값으로 순서를 지킨다 — DB 기본 키로 쓰면 쌓이는 순서대로 정렬된다 */
function uuidV7(count: number) {
  const ms = Date.now();
  let seq = crypto.getRandomValues(new Uint16Array(1))[0] & 0x7ff; // 절반에서 시작해 넘치지 않게
  return Array.from({ length: count }, () => {
    const b = crypto.getRandomValues(new Uint8Array(16));
    let t = ms;
    for (let i = 5; i >= 0; i--) {
      b[i] = t & 0xff;
      t = Math.floor(t / 256);
    }
    b[6] = 0x70 | ((seq >> 8) & 0x0f);
    b[7] = seq & 0xff;
    seq = (seq + 1) & 0xfff;
    b[8] = (b[8] & 0x3f) | 0x80;
    return dashed(toHex(b));
  });
}

export function generate(version: Version, count: number, upper: boolean, hyphen: boolean) {
  const ids = version === "v7" ? uuidV7(count) : Array.from({ length: count }, () => crypto.randomUUID());
  return ids.map((id) => {
    const s = hyphen ? id : id.replace(/-/g, "");
    return upper ? s.toUpperCase() : s;
  });
}
