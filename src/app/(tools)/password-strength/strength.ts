import { num } from "@/lib/format";

// 많이 쓰는 비밀번호 — 공격자가 가장 먼저 넣어 보는 목록의 앞부분(한글 자판 그대로 친 영문 gkswls·dkssud 포함)
const COMMON = [
  "password", "passw0rd", "123456", "1234567", "12345678", "123456789", "1234567890", "12345", "1234", "111111", "000000", "123123", "654321",
  "qwerty", "qwerty123", "qwer1234", "asdf1234", "zxcvbnm", "abc123", "abcd1234", "1q2w3e4r", "1q2w3e4r5t", "1qaz2wsx", "q1w2e3r4", "iloveyou",
  "admin", "welcome", "letmein", "monkey", "dragon", "sunshine", "princess", "football", "baseball", "superman", "master", "shadow", "login",
  "starwars", "whatever", "trustno1", "hello", "freedom", "charlie", "test", "guest", "root", "toor", "love", "secret", "gkswls", "dkssud",
];
const KEY_ROWS = ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm", "abcdefghijklmnopqrstuvwxyz"];

const SETS = [
  { label: "소문자", test: /[a-z]/, size: 26 },
  { label: "대문자", test: /[A-Z]/, size: 26 },
  { label: "숫자", test: /[0-9]/, size: 10 },
  { label: "특수문자", test: /[^a-zA-Z0-9\s\u0080-￿]/, size: 33 },
  { label: "공백", test: /\s/, size: 1 },
  { label: "한글 등", test: /[\u0080-￿]/, size: 100 },
];

// 같은 글자 반복·키보드/알파벳 순서는 거의 추측된다고 보고 1비트만
function predictable(prev: string, cur: string) {
  const a = prev.toLowerCase();
  const b = cur.toLowerCase();
  if (a === b) return true;
  return KEY_ROWS.some((row) => {
    const i = row.indexOf(a);
    return i >= 0 && (row[i + 1] === b || row[i - 1] === b);
  });
}

export function analyze(pw: string) {
  const chars = [...pw];
  const used = SETS.filter((s) => s.test.test(pw));
  const per = Math.log2(Math.max(used.reduce((s, x) => s + x.size, 0), 2));
  let bits = 0;
  let weak = 0;
  chars.forEach((c, i) => {
    if (i > 0 && predictable(chars[i - 1], c)) {
      bits += 1;
      weak++;
    } else bits += per;
  });
  const lower = pw.toLowerCase();
  const exact = COMMON.includes(lower);
  // 흔한 낱말이 들어 있으면 그 부분은 낱말 하나(약 10비트)로 본다
  const word = COMMON.filter((w) => w.length >= 4 && lower.includes(w)).sort((x, y) => y.length - x.length)[0];
  if (word) bits = Math.max(0, bits - word.length * per + 10);
  const year = /(19|20)\d{2}/.test(pw);
  if (year) bits = Math.max(0, bits - 3);
  if (exact) bits = Math.min(bits, 5);
  return { bits: Math.round(bits), used: used.map((s) => s.label), exact, word, weak, year, length: chars.length };
}

/** 맞힐 때까지 평균 시간 = 2^비트 / 2 / 초당 시도 */
export function duration(bits: number, perSecond: number) {
  const sec = 2 ** bits / 2 / perSecond;
  if (sec < 1) return "바로";
  const units: [number, string][] = [[60, "초"], [60, "분"], [24, "시간"], [365, "일"], [10000, "년"], [10000, "만 년"], [10000, "억 년"]];
  let v = sec;
  for (const [step, name] of units) {
    if (v < step) return `약 ${num(Math.floor(v))}${name}`;
    v /= step;
  }
  return "1조 년 이상";
}

export function level(bits: number): { label: string; tone: "danger" | "warning" | "ok" } {
  if (bits < 30) return { label: "매우 약함", tone: "danger" };
  if (bits < 45) return { label: "약함", tone: "danger" };
  if (bits < 60) return { label: "보통", tone: "warning" };
  if (bits < 80) return { label: "강함", tone: "ok" };
  return { label: "매우 강함", tone: "ok" };
}

export const ATTACKS: [string, number][] = [
  ["온라인 (시도 제한)", 10],
  ["유출 + 느린 해시 (bcrypt)", 1e4],
  ["유출 + 빠른 해시 (GPU)", 1e11],
];

export function tips(r: ReturnType<typeof analyze>) {
  return [
    r.exact && "아주 흔한 비밀번호예요",
    !r.exact && r.word && `흔한 낱말(${r.word})이 들어 있어요`,
    r.length < 12 && "12자보다 짧아요",
    r.used.length < 3 && "글자 종류가 셋보다 적어요",
    r.weak > 0 && `반복·순서대로인 글자 ${r.weak}개`,
    r.year && "연도가 들어 있어요",
  ].filter((t): t is string => Boolean(t));
}
