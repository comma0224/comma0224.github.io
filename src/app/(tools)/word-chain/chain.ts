// 끝말잇기 — 낱말: han-dle/pd-korean-noun-list-for-wordles (CC0, 표준국어대사전 표제어·한국어 학습용 어휘에서 뽑은 명사)
// public/word-chain/words.txt(2글자 이상 전체) · common.txt(학습용 어휘 — 컴퓨터가 쉬움에서 씀)


const BASE = 0xac00;
const JUNG = 21;
const JONG = 28;

// 두음법칙 — 첫소리 ㄹ·ㄴ 이 단어 첫머리에서 바뀌는 글자
function dueum(syllable: string): string | null {
  const code = syllable.charCodeAt(0) - BASE;
  if (code < 0 || code >= 11172) return null;
  const cho = Math.floor(code / (JUNG * JONG));
  const jung = Math.floor((code % (JUNG * JONG)) / JONG);
  const jong = code % JONG;
  const make = (c: number) => String.fromCharCode(BASE + (c * JUNG + jung) * JONG + jong);
  // 이·야·여·예·요·유 계열 모음: ㅑ2 ㅒ3 ㅕ6 ㅖ7 ㅛ12 ㅠ17 ㅣ20
  const iVowel = [2, 3, 6, 7, 12, 17, 20].includes(jung);
  if (cho === 5) return make(iVowel ? 11 : 2); // ㄹ → ㅇ / ㄴ
  if (cho === 2 && iVowel) return make(11); // ㄴ → ㅇ
  return null;
}

// 다음 단어가 시작할 수 있는 글자 (원래 글자 + 두음법칙)
export function startsFor(word: string) {
  const last = word[word.length - 1];
  const alt = dueum(last);
  return alt ? [last, alt] : [last];
}

export interface Dictionary {
  all: Set<string>;
  byFirst: Map<string, string[]>;
  common: Map<string, string[]>;
  syllables: Set<string>; // 학습용 어휘에 나오는 글자 — 낯선 글자로 된 낱말은 컴퓨터가 쓰지 않음
}

let loading: Promise<Dictionary> | null = null;

function index(words: string[]) {
  const map = new Map<string, string[]>();
  for (const w of words) {
    const list = map.get(w[0]);
    if (list) list.push(w);
    else map.set(w[0], [w]);
  }
  return map;
}

export function loadDictionary() {
  loading ??= Promise.all(
    ["words", "common"].map((name) =>
      fetch(`/word-chain/${name}.txt`).then((r) => {
        if (!r.ok) throw new Error("words");
        return r.text();
      }),
    ),
  ).then(([all, common]) => {
    const words = all.split("\n").filter(Boolean);
    const commonWords = common.split("\n").filter(Boolean);
    // 학습용 어휘 230개(김치찌개·고등학교 등)는 words 에 없어 컴퓨터는 쓰는데 사람이 치면 "사전에 없는 낱말"이었음 — 둘 다 받음
    return { all: new Set([...words, ...commonWords]), byFirst: index(words), common: index(commonWords), syllables: new Set(commonWords.join("")) };
  });
  loading.catch(() => (loading = null));
  return loading;
}

// 이 글자로 끝나면 이을 낱말이 있는지
export const canContinue = (dict: Dictionary, word: string, used: Set<string>) =>
  startsFor(word).some((s) => dict.byFirst.get(s)?.some((w) => !used.has(w)));

export type Level = "easy" | "hard";

// 컴퓨터 차례 — 쉬움: 학습용 어휘 중 사람이 이을 수 있는 낱말 / 어려움: 이을 낱말이 없는(한방) 낱말을 먼저
export function pickWord(dict: Dictionary, prev: string, used: Set<string>, level: Level, randomIndex: (n: number) => number): string | null {
  const starts = startsFor(prev);
  const fresh = (list: string[] | undefined) => (list ?? []).filter((w) => !used.has(w));
  const pick = (list: string[]) => (list.length ? list[randomIndex(list.length)] : null);
  if (level === "hard") {
    const all = starts.flatMap((s) => fresh(dict.byFirst.get(s))).filter((w) => w.length <= 3 && [...w].every((c) => dict.syllables.has(c)));
    const killers = all.filter((w) => !canContinue(dict, w, used));
    return pick(killers) ?? pick(all);
  }
  const common = starts.flatMap((s) => fresh(dict.common.get(s))).filter((w) => canContinue(dict, w, used));
  if (common.length) return pick(common);
  const all = starts.flatMap((s) => fresh(dict.byFirst.get(s))).filter((w) => w.length <= 3 && [...w].every((c) => dict.syllables.has(c)) && canContinue(dict, w, used));
  return pick(all);
}
