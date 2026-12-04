// 도구 목록 — 이 사이트의 원본은 이 파일 하나(백엔드·DB 가 없다). 첫 화면·도구 화면 제목·검색엔진 설명이 모두 여기서 나온다.
// 도구를 더하면: 여기 한 줄 + src/app/(tools)/<slug>/page.tsx. comma.rest 에 이미 있는 도구는 url 만 적어 그쪽으로 보낸다(두 곳을 따로 고치지 않게)

export const GROUPS = ["메이플", "계산·단위", "금융·세금", "건강·생활", "텍스트·문서", "이미지·미디어", "개발", "개발 참고", "학습", "게임·놀이"] as const;
export type Group = (typeof GROUPS)[number];

export interface Tool {
  slug: string;
  name: string;
  /** 이름 옆 ? 와 검색엔진 설명 — 한 문장 */
  description: string;
  /** lucide 아이콘 이름(kebab-case) */
  icon: string;
  group: Group;
  /** comma.rest 에 있는 도구 — 칸을 누르면 그쪽으로 */
  url?: string;
}

export const COMMA = "https://comma.rest";

export const TOOLS: Tool[] = [
  // comma.rest 에 있는 공개 도구 — 링크만
  { slug: "calculator", name: "계산기", description: "누른 차례대로 셈하는 기본 계산기", icon: "calculator", group: "계산·단위", url: `${COMMA}/$calculator` },
  { slug: "stopwatch", name: "스톱워치", description: "구간 기록이 되는 스톱워치", icon: "timer", group: "건강·생활", url: `${COMMA}/$stopwatch` },
  { slug: "timer", name: "타이머", description: "시간이 다 되면 소리로 알려 주는 타이머", icon: "alarm-clock", group: "건강·생활", url: `${COMMA}/$timer` },
  { slug: "weather", name: "날씨", description: "지역을 찾아 지금 날씨와 예보를 봐요", icon: "cloud-sun", group: "건강·생활", url: `${COMMA}/$weather` },

  // 이 사이트 도구
  { slug: "base64", name: "Base64 변환기", description: "글자·파일을 Base64 로 바꾸고 되돌려요", icon: "binary", group: "개발" },
  { slug: "url-converter", name: "URL 변환기", description: "주소에 넣을 글자를 %로 바꾸고 되돌려요. 주소면 쿼리 값을 표로 보여 줘요", icon: "link", group: "개발" },
  { slug: "hash", name: "해시·HMAC 생성기", description: "글자·파일의 SHA-256·SHA-512·SHA-384·SHA-1·MD5 를 한꺼번에 만들고, 받은 해시와 같은지 찾아요", icon: "hash", group: "개발" },
  { slug: "uuid-generator", name: "UUID 생성기", description: "UUID v4(무작위)·v7(시간 순서)을 한 번에 1,000개까지 만들어요", icon: "fingerprint-pattern", group: "개발" },
  { slug: "password-generator", name: "비밀번호 생성기", description: "고른 글자 종류를 하나씩은 꼭 넣은 안전한 무작위 비밀번호를 만들어요", icon: "key-round", group: "개발" },
];

export const toolOf = (slug: string) => TOOLS.find((t) => t.slug === slug && !t.url);
export const hrefOf = (t: Tool) => t.url ?? `/${t.slug}/`;
