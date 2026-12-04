// IPv4·IPv6 주소 계산 — 주소를 부호 없는 정수(bigint, IPv4 32비트·IPv6 128비트)로 다룬다

export type Version = 4 | 6;
export interface Ip { version: Version; value: bigint }

export const bitsOf = (version: Version) => (version === 4 ? 32 : 128);
const fill = (s: string, n: number) => "0".repeat(Math.max(0, n - s.length)) + s;

function parseV4(text: string): bigint | null {
  const parts = text.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return null;
  return parts.reduce((n, p) => n * 256n + BigInt(p), 0n);
}

// '2001:db8::1' · '::' · '::ffff:192.168.0.1'(끝에 IPv4) — 영역 표시(%eth0)는 받지 않는다
function parseV6(text: string): bigint | null {
  let body = text.toLowerCase();
  const v4 = /(?:^|:)(\d{1,3}(?:\.\d{1,3}){3})$/.exec(body);
  if (v4) {
    const n = parseV4(v4[1]);
    if (n === null) return null;
    body = `${body.slice(0, body.length - v4[1].length)}${(n >> 16n).toString(16)}:${(n & 0xffffn).toString(16)}`;
  }
  const halves = body.split("::");
  if (halves.length > 2) return null;
  const read = (part: string) => (part === "" ? [] : part.split(":"));
  const head = read(halves[0]);
  const rest = halves.length === 2 ? read(halves[1]) : [];
  if ([...head, ...rest].some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  const known = head.length + rest.length;
  if (halves.length === 2 ? known > 7 : known !== 8) return null;
  return [...head, ...Array<string>(8 - known).fill("0"), ...rest].reduce((n, g) => (n << 16n) | BigInt(`0x${g}`), 0n);
}

export function parseIp(text: string): Ip | null {
  const t = text.trim();
  const version: Version = t.includes(":") ? 6 : 4;
  const value = version === 6 ? parseV6(t) : parseV4(t);
  return value === null ? null : { version, value };
}

// IPv6 는 RFC 5952 줄임 표기(소문자, 앞 0 빼기, 가장 긴 0 묶음(2칸 이상, 같으면 앞)을 ::)
export function formatIp({ version, value }: Ip) {
  if (version === 4) return [24n, 16n, 8n, 0n].map((s) => String((value >> s) & 0xffn)).join(".");
  const groups = Array.from({ length: 8 }, (_, i) => Number((value >> BigInt((7 - i) * 16)) & 0xffffn));
  let best = -1;
  let bestLen = 1;
  for (let i = 0; i < 8; i++) {
    let len = 0;
    while (i + len < 8 && groups[i + len] === 0) len++;
    if (len > bestLen) [best, bestLen] = [i, len];
  }
  const hex = groups.map((g) => g.toString(16));
  return best < 0 ? hex.join(":") : `${hex.slice(0, best).join(":")}::${hex.slice(best + bestLen).join(":")}`;
}

/** IPv6 펼친 표기 — 0 을 모두 채운 8칸 */
export const explodeV6 = (value: bigint) => fill(value.toString(16), 32).match(/.{4}/g)!.join(":");

export function maskOf(prefix: number, version: Version) {
  const bits = BigInt(bitsOf(version));
  const all = (1n << bits) - 1n;
  return (all << (bits - BigInt(prefix))) & all;
}

/** IPv4 2진수 — 8자리씩 점으로 */
export const binary = (value: bigint) => [24n, 16n, 8n, 0n].map((s) => fill(((value >> s) & 0xffn).toString(2), 8)).join(".");

/** '192.168.0.10/24' · '192.168.0.10 255.255.255.0' · '2001:db8::1/64'. 접두사가 없으면 한 주소(/32·/128) */
export function parseCidr(text: string): { ip: Ip; prefix: number } | null {
  const m = /^\s*([0-9a-fA-F.:]+)\s*(?:\/\s*(\d{1,3})|\s+([\d.]+))?\s*$/.exec(text);
  if (!m) return null;
  const ip = parseIp(m[1]);
  if (!ip) return null;
  if (m[3]) {
    const mask = ip.version === 4 ? parseIp(m[3]) : null;
    if (!mask || mask.version !== 4) return null;
    const prefix = mask.value.toString(2).replace(/0+$/, "").length;
    return maskOf(prefix, 4) === mask.value ? { ip, prefix } : null;
  }
  const bits = bitsOf(ip.version);
  const prefix = m[2] === undefined ? bits : Number(m[2]);
  return prefix <= bits ? { ip, prefix } : null;
}

// 쓸 수 있는 주소: IPv4 는 네트워크·브로드캐스트를 빼고(/31·/32 는 모두),
// IPv6 는 브로드캐스트가 없고 첫 주소(Subnet-Router anycast, RFC 4291)만 뺀다(/127·/128 은 모두) — python ipaddress 의 hosts() 와 같은 기준
export function subnet({ version, value }: Ip, prefix: number) {
  const bits = bitsOf(version);
  const mask = maskOf(prefix, version);
  const network = value & mask;
  const size = 1n << BigInt(bits - prefix);
  const last = network + size - 1n;
  const whole = prefix >= bits - 1;
  const first = whole ? network : network + 1n;
  const usableLast = whole || version === 6 ? last : last - 1n;
  return { mask, network, last, first, usableLast, size, hosts: usableLast - first + 1n };
}

const RANGES: [Version, string, string][] = [
  [6, "::/128", "지정 안 됨"],
  [6, "::1/128", "루프백 (내 컴퓨터)"],
  [6, "::ffff:0:0/96", "IPv4 대응 주소"],
  [6, "fe80::/10", "링크 로컬 (자동 할당)"],
  [6, "fc00::/7", "고유 로컬 (내부망)"],
  [6, "ff00::/8", "멀티캐스트"],
  [6, "2001:db8::/32", "문서·예시용"],
  [6, "2000::/3", "공인"],
  [4, "10.0.0.0/8", "사설 (내부망)"],
  [4, "172.16.0.0/12", "사설 (내부망)"],
  [4, "192.168.0.0/16", "사설 (내부망)"],
  [4, "127.0.0.0/8", "루프백 (내 컴퓨터)"],
  [4, "169.254.0.0/16", "링크 로컬 (자동 할당)"],
  [4, "100.64.0.0/10", "통신사 공유 (CGNAT)"],
  [4, "224.0.0.0/4", "멀티캐스트"],
  [4, "0.0.0.0/8", "이 네트워크 (예약)"],
  [4, "240.0.0.0/4", "예약 (사용 안 함)"],
];

/** 주소 종류 (RFC 6890·4291·4193 등) — 위에서부터 처음 맞는 범위 */
export function kindOf(ip: Ip) {
  for (const [v, cidr, name] of RANGES) {
    if (v !== ip.version) continue;
    const c = parseCidr(cidr)!;
    if ((ip.value & maskOf(c.prefix, v)) === c.ip.value) return name;
  }
  return ip.version === 4 ? "공인" : "예약";
}
