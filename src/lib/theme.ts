import type { Word } from "@/lib/i18n";

// 화면 모드·색 테마 — 고른 값은 이 브라우저에 남긴다(localStorage). 고르지 않았으면 기기 설정·라벤더
export type ThemeChoice = "system" | "light" | "dark";
export type ColorChoice = "lavender" | "sky" | "sprout" | "peach" | "mono";

export const THEME_KEY = "theme"; // light | dark, 없으면 기기 따라가기
export const COLOR_KEY = "color"; // lavender 빼고 나머지, 없으면 라벤더

// 테마 이름은 색 이름 대신 꽃·자연 이름(사용자 11-17)
// 메뉴의 색 점은 값을 여기 적지 않고 점에 data-color 를 붙여 globals.css '색 테마' 값을 그대로 쓴다(theme-menu.tsx)
export const COLORS: { value: ColorChoice; label: Word }[] = [
  { value: "lavender", label: "라벤더" },
  { value: "sky", label: "하늘" },
  { value: "sprout", label: "새싹" },
  { value: "peach", label: "복숭아" },
  { value: "mono", label: "모노" },
];

/** 저장된 색 이름 → 색 테마(메모·일정 색) — ''(고른 적 없음)·모르는 값은 라벤더 */
export const colorChoice = (value: string): ColorChoice => COLORS.find((c) => c.value === value)?.value ?? "lavender";

const COLOR_VALUES: string[] = COLORS.map((c) => c.value).filter((v) => v !== "lavender");

// <head> 에서 화면을 그리기 전에 돈다 — 어두운 모드·고른 색이 기본값으로 번쩍였다 바뀌지 않게(Next 문서 'Preventing Flash' 방식)
// __applyTheme(모드?, 색?) — 값을 주면 저장하지 않고 그 값으로 그린다(메뉴에서 미리 보기), 안 주면 저장된 값으로
export const themeScript = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),C=${JSON.stringify(COLOR_VALUES)};function g(k){try{return localStorage.getItem(k)}catch(e){return null}}function a(T,P){var t=T!==undefined?T:g("${THEME_KEY}"),k=t==="dark"||(t!=="light"&&m.matches),c=P!==undefined?P:g("${COLOR_KEY}");d.classList.toggle("dark",k);d.style.colorScheme=k?"dark":"light";if(C.indexOf(c)>=0)d.dataset.color=c;else delete d.dataset.color}a();m.addEventListener("change",function(){a()});window.__applyTheme=a})()`;

// 바로 바꾼다(겹쳐 바뀌는 효과는 뺐다 — 사용자 11-17, next/CLAUDE.md 색). 바꾸는 순간만 요소의 색 애니메이션(transition-colors 등)을
// 끈다 — 켜 두면 도구 아이콘처럼 그런 요소만 옛 색에서 천천히 따라와 늦게 바뀌어 보였다. 다음 그림 뒤에 다시 켠다
function apply(theme?: string | null, color?: string | null) {
  const d = document.documentElement;
  d.classList.add("theme-switching");
  (window as unknown as { __applyTheme?: (t?: string | null, c?: string | null) => void }).__applyTheme?.(theme, color);
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.remove("theme-switching")));
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // 저장소를 못 쓰는 브라우저(사생활 보호 모드 등)는 이번 화면에만 적용
  }
  apply();
}

export function readTheme(): ThemeChoice {
  const t = read(THEME_KEY);
  return t === "light" || t === "dark" ? t : "system";
}

export function saveTheme(choice: ThemeChoice) {
  save(THEME_KEY, choice === "system" ? null : choice);
}

export function readColor(): ColorChoice {
  const c = read(COLOR_KEY);
  return c !== null && COLOR_VALUES.includes(c) ? (c as ColorChoice) : "lavender";
}

export function saveColor(choice: ColorChoice) {
  save(COLOR_KEY, choice === "lavender" ? null : choice);
}

// 메뉴에서 마우스를 올리거나 키보드로 옮기면 저장하지 않고 잠깐 그려 본다. 고르지 않고 벗어나면 endPreview 로 저장된 값에 돌아간다
export function previewTheme(choice: ThemeChoice) {
  apply(choice === "system" ? null : choice, read(COLOR_KEY));
}

export function previewColor(choice: ColorChoice) {
  apply(read(THEME_KEY), choice === "lavender" ? null : choice);
}

export function endPreview() {
  apply();
}
