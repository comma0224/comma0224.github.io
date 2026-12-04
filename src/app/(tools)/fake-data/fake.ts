import { pad2 } from "@/lib/format";
import { randomIndex } from "@/lib/random";
import { type Row, write } from "@/lib/table-data";

export type Key = "id" | "name" | "gender" | "birth" | "phone" | "email" | "region";
export type Format = "json" | "csv" | "sql";

export const FIELDS: { key: Key; label: string }[] = [
  { key: "id", label: "번호" },
  { key: "name", label: "이름" },
  { key: "gender", label: "성별" },
  { key: "birth", label: "생년월일" },
  { key: "phone", label: "휴대폰" },
  { key: "email", label: "이메일" },
  { key: "region", label: "지역" },
];

// 성씨는 많은 순으로 여러 번 넣어 흔한 성이 더 자주 나오게
const SURNAMES = "김김김김이이이박박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진나지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예경봉";
const MALE = ["민준", "서준", "도윤", "예준", "시우", "하준", "주원", "지호", "지후", "준우", "현우", "건우", "우진", "선우", "연우", "유준", "정우", "승우", "승현", "시윤", "준혁", "은우", "지환", "승민", "지훈", "유찬", "성민", "동현", "재윤", "태윤"];
const FEMALE = ["서연", "서윤", "지우", "서현", "민서", "하은", "하윤", "윤서", "지유", "지민", "채원", "수아", "지아", "지윤", "은서", "다은", "예은", "수빈", "소율", "예린", "하린", "지원", "유나", "시은", "채은", "윤아", "예서", "수민", "가은", "서아"];
const WORDS = ["sky", "blue", "star", "moon", "sun", "river", "cloud", "tree", "happy", "cool", "tiger", "cat", "dog", "bear", "apple", "coffee", "music", "pixel", "code", "light"];
const DOMAINS = ["example.com", "example.net", "example.org"]; // 예시용으로 정해 둔 도메인 — 진짜 메일이 가지 않게
const REGIONS = ["서울", "부산", "대구", "인천", "광주", "대전", "울산", "세종", "경기", "강원", "충북", "충남", "전북", "전남", "경북", "경남", "제주"];

const pick = <T,>(list: readonly T[]) => list[randomIndex(list.length)];
const digits = (n: number) => Array.from({ length: n }, () => randomIndex(10)).join("");

function makeRow(id: number): Record<Key, string | number> {
  const male = randomIndex(2) === 0;
  const year = 1960 + randomIndex(46);
  const month = 1 + randomIndex(12);
  const day = 1 + randomIndex(new Date(year, month, 0).getDate());
  return {
    id,
    name: pick([...SURNAMES]) + pick(male ? MALE : FEMALE),
    gender: male ? "M" : "F",
    birth: `${year}-${pad2(month)}-${pad2(day)}`,
    // 가운데 0000 은 실제로 주지 않는 번호(010 가운데 자리는 2~9로 시작) — 진짜 사람에게 걸리지 않게
    phone: `010-0000-${digits(4)}`,
    email: `${pick(WORDS)}${pick(WORDS)}${digits(3)}@${pick(DOMAINS)}`,
    region: pick(REGIONS),
  };
}

export const generate = (count: number) => Array.from({ length: count }, (_, i) => makeRow(i + 1));

const sqlValue = (v: unknown) => (typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);

export function serialize(all: ReturnType<typeof generate>, keys: Key[], format: Format, table: string) {
  if (!all.length || !keys.length) return "";
  const rows: Row[] = all.map((r) => Object.fromEntries(keys.map((k) => [k, r[k]])));
  if (format !== "sql") return write(rows, format);
  return `INSERT INTO ${table.trim() || "users"} (${keys.join(", ")}) VALUES\n${rows.map((r) => `  (${keys.map((k) => sqlValue(r[k])).join(", ")})`).join(",\n")};`;
}
