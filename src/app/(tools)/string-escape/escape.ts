// 문자열 리터럴·유니코드·SQL·정규식 이스케이프와 되돌리기

const hex4 = (code: number) => (code | 0x10000).toString(16).toUpperCase().slice(1); // 0xFFFF 아래만 들어온다

const SHORT: Record<string, string> = { '\\': '\\\\', '"': '\\"', '\n': '\\n', '\r': '\\r', '\t': '\\t', '\b': '\\b', '\f': '\\f' };
const SHORT_BACK: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0', '"': '"', "'": "'", '\\': '\\', '/': '/', '`': '`' };

const REGEX_SPECIAL = /[.*+?^${}()|[\]\\/]/g;

// JSON·Java·JS 문자열 리터럴 안에 넣을 수 있게
function escapeString(s: string) {
  return s.replace(/[\\"\u0000-\u001f]/g, (c) => SHORT[c] ?? `\\u${hex4(c.charCodeAt(0))}`);
}

function unescapeString(s: string) {
  return s.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|[\s\S])/g, (all, body: string, cp?: string, u?: string, x?: string) => {
    if (cp) return String.fromCodePoint(parseInt(cp, 16));
    if (u || x) return String.fromCharCode(parseInt((u ?? x)!, 16));
    if (body in SHORT_BACK) return SHORT_BACK[body];
    throw new Error(`알 수 없는 이스케이프 '${all}' 가 있어요..`);
  });
}

// ASCII 밖 글자 → \uXXXX (properties 파일·Java 소스용, 이모지는 두 개로)
const escapeUnicode = (s: string) => s.replace(/[^\u0000-\u007f]/g, (c) => `\\u${hex4(c.charCodeAt(0))}`);
const unescapeUnicode = (s: string) =>
  s.replace(/\\u\{([0-9a-fA-F]+)\}|\\u([0-9a-fA-F]{4})/g, (_, cp?: string, u?: string) => (cp ? String.fromCodePoint(parseInt(cp, 16)) : String.fromCharCode(parseInt(u!, 16))));

export const CONVERT: Record<"string" | "unicode" | "sql" | "regex", [(s: string) => string, (s: string) => string]> = {
  string: [escapeString, unescapeString],
  unicode: [escapeUnicode, unescapeUnicode],
  sql: [(s) => s.replaceAll("'", "''"), (s) => s.replaceAll("''", "'")],
  regex: [(s) => s.replace(REGEX_SPECIAL, '\\$&'), (s) => s.replace(/\\([.*+?^${}()|[\]\\/])/g, '$1')],
};
