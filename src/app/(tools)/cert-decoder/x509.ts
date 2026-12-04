// X.509 인증서 해석 — DER(ASN.1)을 직접 읽음. 서명 검증·체인 확인은 하지 않음

// 사용자에게 그대로 보여 줄 오류
class CertError extends Error {}

interface Node {
  tag: number;
  /** 0 유니버설 · 2 문맥([0] 등) */
  cls: number;
  constructed: boolean;
  content: Uint8Array;
  /** 태그부터 끝까지 (원본 바이트) */
  raw: Uint8Array;
  children: Node[];
}

function parse(bytes: Uint8Array, start = 0, end = bytes.length): Node[] {
  const nodes: Node[] = [];
  let pos = start;
  while (pos < end) {
    const first = bytes[pos];
    const tag = first & 0x1f;
    if (tag === 0x1f) throw new CertError('지원하지 않는 형식이에요..');
    let len = bytes[pos + 1];
    let at = pos + 2;
    if (len & 0x80) {
      const n = len & 0x7f;
      if (n < 1 || n > 4) throw new CertError('인증서 길이를 읽지 못했어요..');
      len = 0;
      for (let i = 0; i < n; i++) len = len * 256 + bytes[at + i];
      at += n;
    }
    if (at + len > end) throw new CertError('인증서가 잘렸어요..');
    const constructed = !!(first & 0x20);
    nodes.push({
      tag,
      cls: first >> 6,
      constructed,
      content: bytes.subarray(at, at + len),
      raw: bytes.subarray(pos, at + len),
      children: constructed ? parse(bytes, at, at + len) : [],
    });
    pos = at + len;
  }
  return nodes;
}

const parseOne = (bytes: Uint8Array) => parse(bytes)[0];

function oid(bytes: Uint8Array) {
  const parts = [Math.floor(bytes[0] / 40), bytes[0] % 40];
  let v = 0;
  for (const b of bytes.subarray(1)) {
    v = v * 128 + (b & 0x7f);
    if (!(b & 0x80)) {
      parts.push(v);
      v = 0;
    }
  }
  return parts.join('.');
}

const hex = (bytes: Uint8Array, sep = ':') => Array.from(bytes, (b) => (b < 16 ? '0' : '') + b.toString(16).toUpperCase()).join(sep);

function text(node: Node) {
  if (node.tag === 30) {
    // BMPString (UTF-16BE)
    let s = '';
    for (let i = 0; i + 1 < node.content.length; i += 2) s += String.fromCharCode((node.content[i] << 8) | node.content[i + 1]);
    return s;
  }
  return new TextDecoder().decode(node.content);
}

function time(node: Node) {
  const s = text(node);
  const m = node.tag === 23 ? /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?Z$/.exec(s) : /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?(?:\.\d+)?Z$/.exec(s);
  if (!m) return NaN;
  let year = Number(m[1]);
  if (node.tag === 23) year += year < 50 ? 2000 : 1900;
  return Date.UTC(year, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0));
}

const NAME_KEYS: Record<string, string> = {
  '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST', '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.5': 'serialNumber', '1.2.840.113549.1.9.1': 'E',
};

const ALGORITHMS: Record<string, string> = {
  '1.2.840.113549.1.1.1': 'RSA',
  '1.2.840.113549.1.1.5': 'SHA1 + RSA',
  '1.2.840.113549.1.1.10': 'RSA-PSS',
  '1.2.840.113549.1.1.11': 'SHA256 + RSA',
  '1.2.840.113549.1.1.12': 'SHA384 + RSA',
  '1.2.840.113549.1.1.13': 'SHA512 + RSA',
  '1.2.840.10045.2.1': 'EC',
  '1.2.840.10045.4.3.2': 'ECDSA + SHA256',
  '1.2.840.10045.4.3.3': 'ECDSA + SHA384',
  '1.2.840.10045.4.3.4': 'ECDSA + SHA512',
  '1.3.101.112': 'Ed25519',
  '1.3.101.113': 'Ed448',
};

const CURVES: Record<string, string> = { '1.2.840.10045.3.1.7': 'P-256', '1.3.132.0.34': 'P-384', '1.3.132.0.35': 'P-521' };

const EXT_KEY_USAGE: Record<string, string> = {
  '1.3.6.1.5.5.7.3.1': '서버 인증', '1.3.6.1.5.5.7.3.2': '클라이언트 인증', '1.3.6.1.5.5.7.3.3': '코드 서명', '1.3.6.1.5.5.7.3.4': '이메일 보호', '1.3.6.1.5.5.7.3.8': '타임스탬프',
};

const KEY_USAGE = ['디지털 서명', '부인 방지', '키 암호화', '데이터 암호화', '키 합의', '인증서 서명', 'CRL 서명', '암호화만', '복호화만'];

function name(node: Node) {
  return node.children.flatMap((set) =>
    set.children.map((pair) => {
      const key = oid(pair.children[0].content);
      return [NAME_KEYS[key] ?? key, text(pair.children[1])] as [string, string];
    }),
  );
}

export interface Certificate {
  version: number;
  serial: string;
  signature: string;
  issuer: [string, string][];
  subject: [string, string][];
  notBefore: number;
  notAfter: number;
  publicKey: string;
  san: string[];
  isCa: boolean | null;
  keyUsage: string[];
  extKeyUsage: string[];
  sha256: string;
  sha1: string;
}

function publicKey(spki: Node) {
  const [alg, bits] = spki.children;
  const algOid = oid(alg.children[0].content);
  const label = ALGORITHMS[algOid] ?? algOid;
  if (algOid === '1.2.840.113549.1.1.1') {
    const modulus = parseOne(bits.content.subarray(1)).children[0].content;
    let i = 0;
    while (modulus[i] === 0) i++;
    const size = (modulus.length - i) * 8 - Math.clz32(modulus[i]) + 24;
    return `RSA ${size}비트`;
  }
  if (algOid === '1.2.840.10045.2.1' && alg.children[1]) {
    const curve = oid(alg.children[1].content);
    return `EC ${CURVES[curve] ?? curve}`;
  }
  return label;
}

async function decodeOne(der: Uint8Array): Promise<Certificate> {
  const cert = parseOne(der);
  const [tbs, sigAlg] = cert?.children ?? [];
  if (!tbs || !sigAlg || tbs.tag !== 16) throw new CertError('X.509 인증서가 아니에요..');
  const f = tbs.children;
  let i = 0;
  let version = 1;
  if (f[0].cls === 2 && f[0].tag === 0) {
    version = f[0].children[0].content[0] + 1;
    i = 1;
  }
  const serial = f[i];
  const issuer = f[i + 2];
  const validity = f[i + 3];
  const subject = f[i + 4];
  const spki = f[i + 5];
  const extensions = f.slice(i + 6).find((n) => n.cls === 2 && n.tag === 3)?.children[0]?.children ?? [];

  const result: Certificate = {
    version,
    serial: hex(serial.content[0] === 0 && serial.content.length > 1 ? serial.content.subarray(1) : serial.content),
    signature: ALGORITHMS[oid(sigAlg.children[0].content)] ?? oid(sigAlg.children[0].content),
    issuer: name(issuer),
    subject: name(subject),
    notBefore: time(validity.children[0]),
    notAfter: time(validity.children[1]),
    publicKey: publicKey(spki),
    san: [],
    isCa: null,
    keyUsage: [],
    extKeyUsage: [],
    sha256: hex(new Uint8Array(await crypto.subtle.digest('SHA-256', der.slice()))),
    sha1: hex(new Uint8Array(await crypto.subtle.digest('SHA-1', der.slice()))),
  };

  for (const ext of extensions) {
    const id = oid(ext.children[0].content);
    const value = parseOne(ext.children[ext.children.length - 1].content);
    if (id === '2.5.29.17') {
      result.san = value.children.map((g) => {
        if (g.tag === 7) {
          if (g.content.length === 4) return Array.from(g.content).join('.');
          return Array.from({ length: g.content.length / 2 }, (_, k) => ((g.content[k * 2] << 8) | g.content[k * 2 + 1]).toString(16)).join(':');
        }
        return g.constructed ? '(기타 이름)' : new TextDecoder().decode(g.content);
      });
    } else if (id === '2.5.29.19') {
      result.isCa = value.children[0]?.tag === 1 ? value.children[0].content[0] !== 0 : false;
    } else if (id === '2.5.29.15') {
      const bytes = value.content.subarray(1);
      result.keyUsage = KEY_USAGE.filter((_, bit) => bytes[bit >> 3] & (0x80 >> (bit & 7)));
    } else if (id === '2.5.29.37') {
      result.extKeyUsage = value.children.map((n) => EXT_KEY_USAGE[oid(n.content)] ?? oid(n.content));
    }
  }
  return result;
}

// PEM 글자(여러 개 가능) 또는 DER 바이트 → 인증서 목록. 틀리면 사용자 문구로 된 Error
export async function decode(input: string | Uint8Array): Promise<Certificate[]> {
  try {
    return await decodeAll(input);
  } catch (e) {
    throw e instanceof CertError ? e : new Error('인증서를 읽지 못했어요..');
  }
}

async function decodeAll(input: string | Uint8Array): Promise<Certificate[]> {
  let ders: Uint8Array[];
  if (typeof input === 'string') {
    const blocks = [...input.matchAll(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/g)].map((m) => m[1]);
    if (!blocks.length) {
      if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(input)) throw new CertError('개인 키예요.. 인증서(BEGIN CERTIFICATE)를 붙여 넣어 주세요. 개인 키는 다른 곳에 붙여 넣지 마세요.');
      // 머리줄 없이 Base64 만 붙여 넣은 경우
      blocks.push(input);
    }
    ders = blocks.map((b) => {
      const clean = b.replace(/\s+/g, '');
      if (!/^[A-Za-z0-9+/]+=*$/.test(clean)) throw new CertError('PEM 인증서를 읽지 못했어요..');
      return Uint8Array.from(atob(clean), (c) => c.charCodeAt(0));
    });
  } else {
    const head = new TextDecoder().decode(input.subarray(0, 64));
    ders = head.includes('-----BEGIN') ? [] : [input];
    if (!ders.length) return decodeAll(new TextDecoder().decode(input));
  }
  return Promise.all(ders.map(decodeOne));
}
