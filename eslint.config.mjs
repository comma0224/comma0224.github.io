import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// 우리 규칙(next/CLAUDE.md)을 기계가 검사한다 — 문서에만 있으면 도구가 늘수록 조금씩 어긋난다(사용자 11-21). 도커 빌드가 lint 를 돌려 어긴 반영은 빌드에서 멈춘다.
// 여기 넣는 것은 '어긴 곳이 하나도 없는' 규칙만 — 예외는 그 줄에 이유와 함께 eslint-disable 로

const FORMAT = "숫자·날짜·정렬은 lib/format 으로(num·pad2·byText·byIso·dateTime …) — 화면마다 적으면 언어를 늘릴 때 고칠 곳이 흩어진다";
const API = "백엔드는 lib/auth 의 api()·send() 로 — 오류 문장·로그인 끊김 처리가 거기 한 곳에 있다";

const EFFECT = "효과 함수는 값을 그대로 돌려주지 않는다 — { } 로 감싸거나 void 를 붙인다(정리 함수를 돌려줄 땐 { return … }). 새 크롬은 scrollTo·scrollIntoView 가 Promise 를 돌려줘 React 가 정리 함수로 알고 부르다 화면이 죽는다";

// 모든 코드
const SYNTAX = [
  { selector: "CallExpression[callee.property.name=/^toLocale(String|DateString|TimeString)$/]", message: FORMAT },
  { selector: "CallExpression[callee.property.name='padStart']", message: FORMAT },
  { selector: "CallExpression[callee.property.name='localeCompare']", message: FORMAT },
  { selector: "CallExpression[callee.name='fetch'] > Literal.arguments:first-child[value=/^\\/api\\//]", message: API },
  { selector: "CallExpression[callee.name=/^use(Layout|Insertion)?Effect$/] > ArrowFunctionExpression.arguments:first-child[body.type=/^(CallExpression|ChainExpression|AwaitExpression|MemberExpression|Identifier|LogicalExpression|ConditionalExpression)$/]", message: EFFECT },
  { selector: "CallExpression[callee.name='fetch'] > TemplateLiteral.arguments:first-child > TemplateElement.quasis:first-child[value.raw=/^\\/api\\//]", message: API },
];

// 화면 모양(받아 온 shadcn 부품 components/ui 는 뺀다) — 클래스 글자 안의 금지 모양
const CLASS = [
  ["(^|\\s)(sm|lg|xl|2xl):", "화면 폭 기준은 md(768px) 하나 — 칸 수는 grid-cols-[repeat(auto-fill,minmax(…))], 놓인 칸 폭 기준은 @md:"],
  ["(^|\\s)text-primary(\\s|$)", "글자는 text-primary-text(파스텔 primary 는 채움에만 — 흰 바탕에서 안 읽힌다)"],
  ["text-\\[\\d+px\\]", "글자 크기는 이름으로(2xs·xs·sm·base·lg·xl·2xl·3xl·4xl)"],
  ["(^|\\s)text-[5-9]xl(\\s|$)", "글자 크기는 4xl(36px)까지 — 2xs·xs·sm·base·lg·xl·2xl·3xl·4xl"],
  ["(^|[\\s:])(text|bg|border)-destructive", "위험 색은 danger 하나로(text-danger·bg-danger·border-danger) — destructive 는 받아 온 부품이 쓰는 같은 색의 다른 이름"],
  ["(^|\\s)dark:", "어두운 화면 값은 토큰이 고른다(globals.css) — 화면에 dark: 를 적지 않는다. 요소에 붙인 색(data-color)은 bg-tint·bg-tint-soft·border-tint-text"],
  ["(^|\\s)(bg-secondary|text-secondary-foreground)(\\s|$)", "회색 채움(secondary)은 쓰지 않는다 — 회색은 상태(올림·비활성)에만"],
].flatMap(([re, message]) => [
  { selector: `Literal[value=/${re}/]`, message },
  { selector: `TemplateElement[value.raw=/${re}/]`, message },
]);

const DIALOGS = ["alert", "confirm", "prompt"].map((name) => ({ name, message: "알림은 toast(), 확인은 ConfirmDialog(components/modal)" }));
const STORAGE = [
  { name: "localStorage", message: "lib/local-value 의 localValue·rawLocal 로 — 이름 규칙('도구:무엇')과 계정이 바뀔 때 지우기가 거기 있다" },
  { name: "sessionStorage", message: "lib/local-value 의 tabFlag 로" },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": ["error", ...DIALOGS, ...STORAGE],
      "no-restricted-syntax": ["error", ...SYNTAX, ...CLASS],
    },
  },
  { files: ["src/components/ui/**"], rules: { "no-restricted-syntax": ["error", ...SYNTAX] } },
  // 브라우저 저장소를 직접 만지는 곳 — 저장 도우미 자신, 그리기 전에 붙여야 하는 값(테마·사이드바), 새로고침 되풀이 막기
  {
    files: ["src/lib/local-value.ts", "src/lib/theme.ts", "src/lib/chunk-reload.ts", "src/components/layout/side-layout.tsx"],
    rules: { "no-restricted-globals": ["error", ...DIALOGS] },
  },
  // 도구 폴더끼리 가져다 쓰지 않는다 — 두 도구 이상이 쓰면 lib/<영역>·components/<영역> 으로 옮긴다(한쪽만 끄거나 권한을 달리할 수 있게)
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [{ regex: "^((\\.\\./)+\\$|@/app/\\(tools\\)/)", message: "다른 도구 폴더를 가져다 쓰지 않는다 — 같이 쓰는 것은 lib/<영역>·components/<영역> 으로" }] }],
    },
  },
  {
    files: ["src/lib/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ regex: "^@/app/", message: "공통 코드(lib·components)는 화면 폴더(app)를 가져다 쓰지 않는다" }] }] },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/maple-watch/**", // 워커·OpenCV(브라우저가 그대로 받는 파일)
  ]),
]);

export default eslintConfig;
