export type Mode = "encode" | "decode";

/** whole: 주소 전체(:/?#& 는 그대로) · plus: 공백을 + 로(폼 전송 방식) */
export function convert(value: string, mode: Mode, whole: boolean, plus: boolean) {
  if (mode === "encode") {
    const out = whole ? encodeURI(value) : encodeURIComponent(value);
    // 공백을 + 로 쓰면 원래 있던 + 는 %2B 로 — encodeURI 는 + 를 그대로 둬서 되돌리면 공백이 된다
    return plus ? out.replace(/\+/g, "%2B").replace(/%20/g, "+") : out;
  }
  const source = plus ? value.replace(/\+/g, " ") : value;
  try {
    return whole ? decodeURI(source) : decodeURIComponent(source);
  } catch {
    throw new Error("% 표기가 맞지 않아요.. % 뒤엔 16진수 두 자리가 와야 해요");
  }
}

/** 주소로 읽기 — 프로토콜이 없으면 https:// 를 붙여 본다('localhost:3000/x' 의 localhost 를 프로토콜로 읽지 않게 :// 나 mailto: 같은 것만 프로토콜로) */
export function readUrl(text: string): URL | null {
  const t = text.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\/|^(mailto|tel|data|urn|file):/i.test(t) ? t : `https://${t}`);
    return url.hostname.includes(".") || url.hostname === "localhost" || !url.protocol.startsWith("http") ? url : null; // 낱말 하나('hello')는 주소로 보지 않는다
  } catch {
    return null;
  }
}

const safeDecode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export const urlParts = (u: URL): [string, string][] => [
  ["프로토콜", u.protocol.replace(/:$/, "")],
  ["호스트", u.hostname],
  ["포트", u.port || "(기본)"],
  ["경로", safeDecode(u.pathname)],
  ["쿼리", u.search ? safeDecode(u.search.slice(1)) : "(없음)"],
  ["해시", u.hash ? safeDecode(u.hash.slice(1)) : "(없음)"],
  ["오리진", u.origin],
];
