/**
 * 헤더 로고 — 사이트 아이콘(src/app/icon.svg)과 같은 그림을 테마 그라데이션(globals.css --logo-1·2·3)으로 그린다(사용자 11-18).
 * 그림 전체를 가림막(logo-shape)으로 만들고 그라데이션 네모 한 장을 그 모양으로 오린다 — 모양마다 그라데이션을 칠하면
 * 자리를 옮긴 별·기울인 고리는 옮기기 전 자리 기준으로 칠해져 색이 이어지지 않는다.
 * 화면 안에 바로 넣는 SVG 라 id 는 logo- 로 시작(다른 SVG — 편집기 예시 등 — 의 id 와 겹치면 마스크가 엉뚱한 모양을 쓴다).
 * 한 화면에 둘을 그리면 id 가 겹쳐 숨긴 쪽 정의를 따라가 안 보인다 — 둘째부터는 id 앞부분(ids)을 다르게(예: 앱 로그인 창 — 숨긴 헤더에도 로고가 있다)
 * 아이콘을 바꾸면 이것도 같이(next/CLAUDE.md '사이트 아이콘')
 */
export function SiteLogo({ className, ids = "logo" }: { className?: string; ids?: string }) {
  const id = (name: string) => `${ids}-${name}`;
  return (
    <svg viewBox="245 -75 1210 1210" className={className} aria-hidden>
      <defs>
        <path id={id("star")} d="M0 -100C10 -30 30 -10 100 0C30 10 10 30 0 100C-10 30 -30 10 -100 0C-30 -10 -10 -30 0 -100Z" />
        <g id={id("comma")}>
          <circle cx="1055" cy="455" r="215" />
          <path d="M1270 455C1260 710 1130 845 930 880C910 880 905 855 920 845C954 823 980 800 999 772C1048 702 1003 680 933 632L1055 455Z" />
        </g>
        <ellipse id={id("ring-hole")} cx="775" cy="480" rx="630" ry="200" transform="rotate(-45 775 480)" />
        <clipPath id={id("ring-front")}>
          <rect x="-2000" y="530" width="6000" height="4000" transform="rotate(-45 825 530)" />
        </clipPath>
        <mask id={id("ring-cut")} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">
          <rect x="-2000" y="-2000" width="6000" height="6000" fill="#fff" />
          <use href={`#${id("ring-hole")}`} fill="#000" />
          <use href={`#${id("comma")}`} fill="#000" stroke="#000" strokeWidth="76" strokeLinejoin="round" />
        </mask>
        <mask id={id("moon-cut")} maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000">
          <rect x="-2000" y="-2000" width="6000" height="6000" fill="#fff" />
          <g clipPath={`url(#${id("ring-front")})`}>
            <use href={`#${id("ring-hole")}`} fill="none" stroke="#000" strokeWidth="76" />
          </g>
          <circle cx="1085" cy="555" r="400" fill="#000" />
        </mask>
        <mask id={id("shape")} maskUnits="userSpaceOnUse" x="245" y="-75" width="1210" height="1210" fill="#fff">
          <g mask={`url(#${id("ring-cut")})`}>
            <ellipse cx="825" cy="530" rx="750" ry="250" transform="rotate(-45 825 530)" />
          </g>
          <circle cx="815" cy="525" r="505" mask={`url(#${id("moon-cut")})`} />
          <use href={`#${id("comma")}`} />
          <use href={`#${id("star")}`} transform="translate(1220 915) scale(1.65)" />
          <use href={`#${id("star")}`} transform="translate(1335 690) rotate(-15)" />
          <use href={`#${id("star")}`} transform="translate(1355 525) rotate(-30) scale(0.65)" />
        </mask>
        <linearGradient id={id("paint")} gradientUnits="userSpaceOnUse" x1="245" y1="-75" x2="1455" y2="1135">
          <stop offset="0" style={{ stopColor: "var(--logo-1)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--logo-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--logo-3)" }} />
        </linearGradient>
      </defs>
      <rect x="245" y="-75" width="1210" height="1210" fill={`url(#${id("paint")})`} mask={`url(#${id("shape")})`} />
    </svg>
  );
}
