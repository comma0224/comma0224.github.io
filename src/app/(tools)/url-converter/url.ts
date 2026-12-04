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

/** 주소면 쿼리 값들 — 되돌린 결과·입력 순으로 처음 주소로 읽히는 것 */
export function queryParams(...texts: string[]): [string, string][] {
  for (const text of texts) {
    try {
      const params = [...new URL(text.trim()).searchParams];
      if (params.length) return params;
    } catch {}
  }
  return [];
}
