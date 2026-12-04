const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
// 아주 긴 수는 화면이 멈추지 않게 자른다
const MAX_LENGTH = 1000;

/** 글자 → bigint. 앞의 -, 0x·0b·0o, 띄어쓰기·밑줄은 무시. 틀리면 Error */
export function parse(text: string, base: number) {
  let s = text.trim().replace(/[\s_]/g, "").toLowerCase();
  const negative = s.startsWith("-");
  if (negative) s = s.slice(1);
  const prefix = ({ 2: "0b", 8: "0o", 16: "0x" } as Record<number, string>)[base];
  if (prefix && s.startsWith(prefix)) s = s.slice(2);
  if (!s) throw new Error("숫자가 없어요..");
  if (s.length > MAX_LENGTH) throw new Error(`${MAX_LENGTH}자리까지만 바꿔요..`);
  let n = 0n;
  const b = BigInt(base);
  for (const ch of s) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) throw new Error(`'${ch}' 는 ${base}진수에 쓸 수 없어요..`);
    n = n * b + BigInt(d);
  }
  return negative ? -n : n;
}

/** 2진수·16진수를 보기 좋게 뒤에서부터 4자리씩 */
export const group = (s: string, size: number) => s.replace(new RegExp(`\\B(?=(.{${size}})+$)`, "g"), " ");
