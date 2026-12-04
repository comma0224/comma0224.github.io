import { isObject, localValue } from "@/lib/local-value";

// 학습 — 브라우저 쪽 공통(진도·오답 노트 저장, 채점). 서버가 없어 정답이 함께 내려온다(연습용) — 진도·오답은 이 브라우저에만

export type Track = "cs" | "math" | "en" | "ja";
export const SPEECH: Partial<Record<Track, string>> = { en: "en-US", ja: "ja-JP" };

/** 문제 파일 한 줄(public/study/<id>/<nn>.json) — 글은 모두 미리 그린 HTML */
export interface Question {
  id: string;
  t: "choice" | "ox" | "short";
  q: string;
  /** 객관식 보기 */
  c?: string[];
  /** 정답 — 객관식 번호 · OX 참거짓 · 단답 표기 목록 */
  a: number | boolean | string[];
  /** 단답 정답 보이기 */
  ah?: string;
  e: string;
}

export const EXAM_SIZE = 20;
export const PASS = 16;
export const REVIEW = 4;
const WRONG_MAX = 300;

export interface Wrong extends Question { n: number; count: number; at: number }
export interface Progress { best: Record<string, number>; wrong: Wrong[] }
const EMPTY: Progress = { best: {}, wrong: [] };

const read = (v: unknown): Progress | undefined => {
  if (!isObject(v)) return undefined;
  const best = isObject(v.best) ? (Object.fromEntries(Object.entries(v.best).filter(([, s]) => typeof s === "number")) as Record<string, number>) : {};
  const wrong = Array.isArray(v.wrong) ? (v.wrong.filter((w) => isObject(w) && typeof w.id === "string" && typeof w.q === "string") as Wrong[]) : [];
  return { best, wrong };
};

const stores = new Map<string, ReturnType<typeof localValue<Progress>>>();
export function progressStore(id: string) {
  let s = stores.get(id);
  if (!s) {
    s = localValue<Progress>(`study:${id}`, EMPTY, read);
    stores.set(id, s);
  }
  return s;
}

/** 시험 결과 저장 — 통과면 최고 점수, 틀린 문제는 오답 노트에(다시 맞히면 빠짐) */
export function saveResult(id: string, n: number, score: number, results: { q: Question; n: number; ok: boolean }[]) {
  const store = progressStore(id);
  const p = store.get();
  const now = Date.now();
  const best = { ...p.best };
  if (score >= PASS && score > (best[n] ?? -1)) best[n] = score;
  const map = new Map(p.wrong.map((w) => [w.id, w]));
  for (const r of results) {
    const old = map.get(r.q.id);
    if (r.ok) map.delete(r.q.id);
    else map.set(r.q.id, { ...r.q, n: r.n, count: (old?.count ?? 0) + 1, at: now });
  }
  const wrong = [...map.values()].sort((a, b) => b.at - a.at).slice(0, WRONG_MAX);
  store.set({ best, wrong });
}

/** 지난 목차의 틀린 문제 중 오래전에 본 것부터 */
export function reviewPick(id: string, n: number, count: number) {
  return progressStore(id).get().wrong.filter((w) => w.n < n).sort((a, b) => a.at - b.at).slice(0, count);
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");
function value(s: string): number | null {
  const t = s.replace(/,/g, "").trim();
  const frac = t.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  return /^-?\d+(?:\.\d+)?$/.test(t) ? Number(t) : null;
}

/** 단답 채점 — 대소문자·띄어쓰기 무시, 숫자(정수·소수·분수)는 값으로 */
export function shortOk(input: string, answers: string[]) {
  const x = norm(input);
  if (!x) return false;
  const xv = value(input);
  return answers.some((a) => norm(a) === x || (xv !== null && value(a) !== null && Math.abs((value(a) as number) - xv) < 1e-9));
}
