import { randomIndex, shuffle } from "@/lib/random";

export type SetKey = "upper" | "lower" | "digit" | "symbol";

export const SETS: { key: SetKey; label: string; chars: string }[] = [
  { key: "upper", label: "대문자 A-Z", chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" },
  { key: "lower", label: "소문자 a-z", chars: "abcdefghijklmnopqrstuvwxyz" },
  { key: "digit", label: "숫자 0-9", chars: "0123456789" },
  { key: "symbol", label: "특수문자 !@#", chars: "!@#$%^&*()-_=+[]{};:,.?/~" },
];

const AMBIGUOUS = /[0Oo1lI|]/g;

export interface Options {
  length: number;
  sets: Record<SetKey, boolean>;
  noAmbiguous: boolean;
}

export const charsets = ({ sets, noAmbiguous }: Options) => SETS.filter((s) => sets[s.key]).map((s) => (noAmbiguous ? s.chars.replace(AMBIGUOUS, "") : s.chars));

/** 고른 종류마다 한 글자씩은 꼭 넣고 나머지를 채운 뒤 섞는다 */
function one(o: Options) {
  const groups = charsets(o);
  const pool = groups.join("");
  const chars = groups.map((g) => g[randomIndex(g.length)]);
  while (chars.length < o.length) chars.push(pool[randomIndex(pool.length)]);
  return shuffle(chars).join("");
}

export const generate = (o: Options, count: number) => (charsets(o).length ? Array.from({ length: count }, () => one(o)) : []);

/** 무작위로 맞혀 보는 데 드는 경우의 수(비트) */
export const entropyBits = (o: Options) => {
  const pool = charsets(o).join("").length;
  return pool ? Math.round(o.length * Math.log2(pool)) : 0;
};

export function strength(bits: number): { label: string; tone: "danger" | "warning" | "ok" } {
  if (bits < 45) return { label: "약함", tone: "danger" };
  if (bits < 60) return { label: "보통", tone: "warning" };
  if (bits < 80) return { label: "강함", tone: "ok" };
  return { label: "매우 강함", tone: "ok" };
}
