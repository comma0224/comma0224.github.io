// Cloudflare DNS over HTTPS(JSON) — 열쇠 없음·CORS 허용이라 브라우저에서 바로 묻는다
export const TYPES = ["A", "AAAA", "CNAME", "MX", "TXT", "NS", "CAA", "SOA"] as const;
export type RecordType = (typeof TYPES)[number];
export const TYPE_NAMES: Record<number, string> = { 1: "A", 2: "NS", 5: "CNAME", 6: "SOA", 15: "MX", 16: "TXT", 28: "AAAA", 257: "CAA" };

export interface Answer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

/** 'https://www.Example.com/path' → 'www.example.com'(한글 도메인은 퓨니코드로) */
export function hostOf(input: string) {
  const t = input.trim();
  if (!t) return "";
  try {
    return new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(t) ? t : `http://${t}`).hostname.replace(/\.$/, "");
  } catch {
    return "";
  }
}

async function query(domain: string, type: RecordType) {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${type}`, { headers: { accept: "application/dns-json" } });
  if (!res.ok) throw new Error();
  return (await res.json()) as { Status: number; Answer?: Answer[] };
}

/** 모든 타입을 한꺼번에 — 없는 도메인이면 null */
export async function lookupAll(domain: string): Promise<Answer[] | null> {
  let answers;
  try {
    answers = await Promise.all(TYPES.map((t) => query(domain, t)));
  } catch {
    throw new Error("조회하지 못했어요.. 인터넷 연결을 보고 다시 해 주세요");
  }
  if (answers.every((a) => a.Status === 3)) return null; // NXDOMAIN
  // CNAME 이 있으면 A 질문에도 CNAME 줄이 섞여 와서, 물은 타입 것만 남긴다
  return TYPES.flatMap((t, i) => (answers[i].Answer ?? []).filter((a) => TYPE_NAMES[a.type] === t));
}

export const ttlText = (s: number) => (s >= 3600 ? `${Math.round(s / 360) / 10}시간` : s >= 60 ? `${Math.round(s / 6) / 10}분` : `${s}초`);
