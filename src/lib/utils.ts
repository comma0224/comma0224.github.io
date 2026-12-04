import { createCn } from "cn/config";

// 클래스 합치기 — 우리 토큰 이름(간격 네 단계·아주 작은 글자)을 알려 줘야 겹칠 때 뒤의 것만 남는다.
// 안 알리면 cn("p-group", "p-inline") 이 둘 다 남아 CSS 순서로 정해져, className 으로 덮어써도 안 먹을 수 있다.
// 쓰는 곳은 모두 여기서 가져온다(shadcn 이 새 부품을 받을 때도 이 경로 — components.json utils)
export const cn = createCn({
  extend: { theme: { spacing: ["tight", "inline", "group", "section"], text: ["2xs"] } },
});
