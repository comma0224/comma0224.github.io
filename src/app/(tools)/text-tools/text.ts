import { byText } from "@/lib/format";

// 텍스트 변환 — 대소문자·이름 표기법, 줄 정리, HTML 이스케이프

export type CaseKey = "upper" | "lower" | "title" | "sentence" | "camel" | "pascal" | "snake" | "kebab" | "constant";

// "helloWorld-foo_bar 2X" → ["hello","World","foo","bar","2","X"] — 낱말 경계(공백·기호·소문자→대문자)
function words(line: string) {
  return line
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

const CASES: Record<CaseKey, (line: string) => string> = {
  upper: (l) => l.toUpperCase(),
  lower: (l) => l.toLowerCase(),
  title: (l) => l.replace(/\p{L}[\p{L}']*/gu, cap),
  sentence: (l) => l.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()),
  camel: (l) => words(l).map((w, i) => (i ? cap(w) : w.toLowerCase())).join(""),
  pascal: (l) => words(l).map(cap).join(""),
  snake: (l) => words(l).map((w) => w.toLowerCase()).join("_"),
  kebab: (l) => words(l).map((w) => w.toLowerCase()).join("-"),
  constant: (l) => words(l).map((w) => w.toUpperCase()).join("_"),
};

export const convertCase = (text: string, key: CaseKey) => text.split("\n").map(CASES[key]).join("\n");

export type Sort = "none" | "asc" | "desc" | "reverse";

export interface LineOptions {
  trim: boolean;
  removeEmpty: boolean;
  unique: boolean;
  sort: Sort;
}


export function tidyLines(text: string, o: LineOptions) {
  let lines = text.split(/\r?\n/);
  if (o.trim) lines = lines.map((l) => l.trim());
  if (o.removeEmpty) lines = lines.filter((l) => l.trim());
  if (o.unique) lines = [...new Set(lines)];
  if (o.sort === "asc") lines.sort(byText);
  if (o.sort === "desc") lines.sort((a, b) => byText(b, a));
  if (o.sort === "reverse") lines.reverse();
  return lines;
}

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c]);

// textarea 의 innerHTML 은 태그를 만들지 않고 글자 참조만 풀어 줌 (문서에 넣지 않음)
export function unescapeHtml(text: string) {
  const el = document.createElement("textarea");
  el.innerHTML = text;
  return el.value;
}
