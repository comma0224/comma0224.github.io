export type Kind = "added" | "removed" | "changed";
export interface Diff {
  path: string;
  kind: Kind;
  before?: unknown;
  after?: unknown;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const keyPath = (base: string, key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`);

/** 객체는 키끼리, 배열은 같은 자리끼리. 키 확인은 hasOwn — 'constructor' 같은 키를 물려받은 속성으로 잘못 찾지 않게 */
export function diff(a: unknown, b: unknown, path = "$", out: Diff[] = []): Diff[] {
  if (Array.isArray(a) && Array.isArray(b)) {
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const p = `${path}[${i}]`;
      if (i >= b.length) out.push({ path: p, kind: "removed", before: a[i] });
      else if (i >= a.length) out.push({ path: p, kind: "added", after: b[i] });
      else diff(a[i], b[i], p, out);
    }
  } else if (isObject(a) && isObject(b)) {
    for (const k of Object.keys(a)) {
      if (!Object.hasOwn(b, k)) out.push({ path: keyPath(path, k), kind: "removed", before: a[k] });
      else diff(a[k], b[k], keyPath(path, k), out);
    }
    for (const k of Object.keys(b)) if (!Object.hasOwn(a, k)) out.push({ path: keyPath(path, k), kind: "added", after: b[k] });
  } else if (a !== b) {
    out.push({ path, kind: "changed", before: a, after: b });
  }
  return out;
}

export const show = (v: unknown) => (v === undefined ? "" : JSON.stringify(v));
