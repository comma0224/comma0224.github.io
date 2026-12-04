import { shortKo } from "@/lib/ko-number";

// 아이콘 주소·메소 요약 — 메이플 서치·플랜이 같이 쓴다

/** 메소 요약(0 이면 '-') — 660억 9967만 → 660.99억 */
export const eok = (n: number) => (n ? shortKo(n) : "-");

/** 우리 공개 파일(public/maple) 주소 — GitHub Pages 는 10분만 캐시해 판 값을 붙이지 않는다 */
export const mapleAsset = (path: string) => path;

/** NEXON 아이콘은 넥슨 주소 그대로(사용자 11-03 — 우리 서버 중계·캐시를 뺌) */
const NEXON_ICON = "https://open.api.nexon.com/static/maplestory/";

/** 아이템 번호 → 아이콘 주소 — 8자리 번호를 자리마다 키와 XOR 해 'A'+값(NEXON 규칙) */
const ICON_KEY = [10, 5, 15, 2, 11, 7, 14, 1];
export function itemIcon(id: number) {
  // eslint-disable-next-line no-restricted-syntax -- 아이템 번호를 8자리 글자로(화면에 보이는 숫자 형식이 아님)
  const code = String(id)
    .padStart(8, "0")
    .split("")
    .map((c, i) => String.fromCharCode(65 + (Number(c) ^ ICON_KEY[i])))
    .join("");
  return `${NEXON_ICON}item/icon/${code}`;
}
