// 숫자 → 한글·한자 금액(정수, 9999경까지)

const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const SMALL = ["", "십", "백", "천"];
const BIG = ["", "만", "억", "조", "경"];
const HANJA_DIGITS = ["", "壹", "貳", "參", "肆", "伍", "陸", "柒", "捌", "玖"];
const HANJA_SMALL = ["", "拾", "佰", "仟"];
const HANJA_BIG = ["", "萬", "億", "兆", "京"];

export const MAX_DIGITS = 20;

/** 낮은 자리부터 네 자리씩 */
function groups(v: string) {
  const out: string[] = [];
  for (let end = v.length; end > 0; end -= 4) out.push(v.slice(Math.max(0, end - 4), end));
  return out;
}

// one: 십·백·천·만 앞의 '일'을 쓸지(읽을 땐 빼고, 계약서·갖은자는 씀)
function spell(v: string, digits: string[], small: string[], big: string[], one: boolean, space = false) {
  const all = groups(v);
  return all
    .map((chunk, i) => {
      const n = Number(chunk);
      if (!n) return "";
      if (!one && i === 1 && n === 1 && all.length === 2) return big[i]; // 맨 앞의 1만은 '만'(1억 1만은 '일억일만')
      let out = "";
      for (let k = 0; k < chunk.length; k++) {
        const d = Number(chunk[k]);
        const place = chunk.length - 1 - k;
        if (d) out += (d === 1 && place > 0 && !one ? "" : digits[d]) + small[place];
      }
      return out + big[i];
    })
    .filter(Boolean)
    .reverse()
    .join(space ? " " : "");
}

const clean = (v: string) => v.replace(/^0+(?=\d)/, "");
const zero = (v: string) => /^0+$/.test(v);

export const toKorean = (value: string, space = false) => (zero(value) ? "영" : spell(clean(value), DIGITS, SMALL, BIG, false, space));
export const toContract = (value: string) => `일금 ${zero(value) ? "영" : spell(clean(value), DIGITS, SMALL, BIG, true)}원정`;
export const toHanja = (value: string) => (zero(value) ? "零" : spell(clean(value), HANJA_DIGITS, HANJA_SMALL, HANJA_BIG, true));
export const withCommas = (value: string) => clean(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/** 숫자 + 단위 — 1억 2,345만 6,789 */
export function toMixed(value: string) {
  if (zero(value)) return "0";
  return groups(clean(value))
    .map((chunk, i) => (Number(chunk) ? withCommas(chunk) + BIG[i] : ""))
    .filter(Boolean)
    .reverse()
    .join(" ");
}
