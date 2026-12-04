import { fullKo, shortKo } from "@/lib/ko-number";

// DPM 숫자 표기 하나(사용자 11-01 — 프로필·순위·보스·최적화가 같은 글자): 요약 '742.53조', 마우스를 올리면 전체 값
export const dpmText = (v: number) => shortKo(Math.round(v));
export const dpmTitle = (v: number) => fullKo(Math.round(v));
/** 차이 '+0.6조(2.1%)' — 부호 + 요약 + (기준 대비 %) */
export const dpmDiff = (diff: number, base: number) => `${diff >= 0 ? "+" : "−"}${shortKo(Math.round(Math.abs(diff)))}(${base ? ((Math.abs(diff) / base) * 100).toFixed(1) : "0.0"}%)`;
