// 큰 정수(2^53 을 넘는 id 등)를 JSON.parse 가 반올림하지 않게 원문 숫자 그대로 둔다 — JSON.rawJSON 이 있는 브라우저(크롬 114+)만, 없으면 일반 parse
type RawJson = { rawJSON: string };
const J = JSON as unknown as { rawJSON?: (text: string) => RawJson; isRawJSON?: (v: unknown) => boolean };

export const isRaw = (v: unknown): v is RawJson => !!J.isRawJSON?.(v);

function parseExact(text: string): unknown {
  const raw = J.rawJSON;
  if (!raw) return JSON.parse(text);
  const reviver = (_k: string, v: unknown, ctx?: { source?: string }) =>
    typeof v === "number" && !Number.isSafeInteger(v) && ctx?.source && /^-?\d+$/.test(ctx.source) ? raw(ctx.source) : v;
  return JSON.parse(text, reviver as (k: string, v: unknown) => unknown);
}

/** 오류 문장의 위치 → 줄·칸 */
function locate(input: string, message: string) {
  const lc = /line (\d+) column (\d+)/.exec(message);
  if (lc) return { line: Number(lc[1]), column: Number(lc[2]) };
  const pos = /position (\d+)/.exec(message);
  if (!pos) return null;
  const before = input.slice(0, Number(pos[1])).split("\n");
  return { line: before.length, column: before[before.length - 1].length + 1 };
}

/** 읽기 — 틀리면 몇째 줄 몇째 칸인지 알려 주는 오류 */
export function parse(input: string): unknown {
  try {
    return parseExact(input);
  } catch (e) {
    const at = locate(input, (e as Error).message);
    if (!at) throw new Error("JSON 형식이 맞지 않아요..");
    const near = (input.split("\n")[at.line - 1] ?? "").slice(Math.max(0, at.column - 20), at.column + 20).trim();
    throw new Error(`${at.line}줄 ${at.column}칸${near ? ` (${near})` : ""} 근처가 맞지 않아요..`);
  }
}

export function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object" && !isRaw(v)) return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]));
  return v;
}

export type Indent = "2" | "4" | "tab" | "min";
export const stringify = (v: unknown, indent: Indent) => (indent === "min" ? JSON.stringify(v) : JSON.stringify(v, null, indent === "tab" ? "\t" : Number(indent)));
