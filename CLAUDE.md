# comma-tools (GitHub `comma0224/comma0224.github.io`)

로그인·백엔드 없이 브라우저에서만 도는 도구 모음 — https://comma0224.github.io (사용자 12-05)

## 정한 것(사용자 12-05)
- 옛 저장소(comma_old·old3·old4·comma-hub)의 도구 가운데 정적으로 되는 것을 **모두** 옮긴다 — 넣은 뒤 남길지는 사용자가 고른다. 옛 코드는 그대로 가져오지 않고 검토해 잘못된 것·불필요한 흐름을 빼고 새로 쓴다
- comma.rest 의 **공개** 도구(계산기·스톱워치·타이머)만 링크(`lib/tools.ts` 의 `url`) — 두 곳을 따로 고치지 않게. MASTER 전용(날씨·메이플 서치·플랜·로그·워치·MVP)은 링크하면 방문자가 못 써서, 정적으로 되는 건 여기로 옮기고 넥슨 API 가 필요한 건 백엔드 목록에(사용자 12-05)
- 메이플 계산기(넥슨 API 없이 도는 것)도 여기에
- 옮기는 방식: 에이전트를 몰아 쓰지 않고 한 도구씩 검토하고 기획을 다시 해서 넣는다(사용자 12-05)
- 학습 자료는 comma.rest `/$study`(master, 계정 진도)도 같은 파일을 읽는다 — 고친 뒤 comma 저장소에서 `ops/study-data.sh`(사용자 12-05)
- 학습 70과목은 연습용으로 옮긴다 — 정답이 브라우저에 내려가도 되고 진도·오답은 이 브라우저에, 자료는 목차마다 나눠 받는다(사용자 12-05)
- 백엔드가 필요한 도구는 옮기지 않고 `docs/inventory.md` '백엔드'에 모은다
- 분류·출처는 `docs/inventory.md`(옛 코드 경로·줄 수·라이브러리)

## 구성
- Next.js 16.4.6 정적 내보내기(`output: "export"` → `out/`), `main` 에 올리면 GitHub Actions(`.github/workflows/pages.yml`)가 lint·tsc·빌드 후 Pages 에 올린다
- 디자인은 comma.rest(`~/projects/comma/next`)의 것을 복사했다 — `globals.css`·`components/ui`·공통 부품·`lib/{format,theme,i18n,local-value,async,utils}`. 규칙은 `~/projects/comma/next/CLAUDE.md` 의 '디자인·색·공통 부품·경계'를 그대로 따른다(ESLint 도 같은 것). comma.rest 쪽 디자인이 바뀌면 여기에도 옮긴다
- 도구 목록 원본은 `src/lib/tools.ts` 하나. 도구 화면은 `src/app/(tools)/<slug>/page.tsx` → `<ToolPage slug>`, 주소 `/<slug>/`
- 도구들이 같이 쓰는 부품은 `src/components/kit/`(입력|결과 변환기·복사·파일·방식 고르기). 도구 폴더끼리 가져다 쓰지 않는다
- 브라우저 저장은 `lib/local-value`(이름 `slug:무엇`) — 로그인이 없어 계정별 나눔은 뺐다
- 무거운 계산은 모듈 Worker 를 못 쓴다(정적 빌드에서 안 뜸) — 그리는 중 표시를 먼저 띄우고(setTimeout) 본 스레드에서, 오래 걸리면 30ms 씩 잘라 돌리고, 한 번 셈한 것은 모듈 변수에 둔다(메이플 어빌리티·스타포스)
- 개발 참고서 `dev-reference`: 옛 old3 참고 화면 85개를 검토·수정한 것, 주제는 `topics.ts`·본문은 `public/dev-reference/<slug>.json`(고를 때만 받음). 옛 HTML 을 블록(표·소제목·글·코드)으로 바꾼 변환·수정 스크립트는 세션 스크래치에만 있었다 — 고칠 땐 JSON 을 직접 고친다
- 학습 69과목: 과목 하나 = 도구 하나(`/study-<과목>/`, 옛 사이트처럼), 화면은 `app/(tools)/[subject]`(목차 `[n]` 은 설명을 빌드 때 HTML 로 구움 — 검색 유입). 자료는 옛 old4 `study*` 를 변환한 것: 과목·목차 `src/content/study/subjects.json`(서버 화면에서만 import)·설명 `src/content/study/<id>/<nn>.html`·문제 `public/study/<id>/<nn>.json`(누를 때 받음) · 도구 줄 `lib/study-tools.ts`. marked·KaTeX 로 미리 그려 방문자 JS 에 marked·katex 가 없다(katex 는 CSS 만). 연습이라 정답이 함께 내려가고 진도·오답은 `study:<id>`. 옛 글의 '이 사이트'(옛 old4 구조)는 '예시 서비스'로 바꿨다

## 옮기는 법
- 옛 판 중 가장 좋은 것(대개 old4)을 읽고, 계산이 맞는지·쓸모없는 상태·중복 코드를 보고 새로 쓴다. 계산 함수는 화면과 나눠 `*.ts` 로
- 화면엔 설명 문장을 적지 않는다(설명은 `tools.ts` 의 description → 이름 옆 ?). 오류·결과는 알림(`toast`), 다만 적는 동안 바로 바뀌는 변환 오류는 결과 칸 아래 한 줄
- 숫자·날짜는 `lib/format`, 알림창(`alert`) 대신 `toast`·`ConfirmDialog`
- 큰 라이브러리(pdf·tesseract·mermaid 등)는 그 도구 화면에서만 `import()` 로 불러온다 — 첫 화면이 무거워지지 않게

## 확인
- `npx tsc --noEmit` · `npm run lint` · `npx next build`
- 화면 확인: `out/` 에서 `python3 -m http.server 3100` → 윈도우 크롬을 화면 없이 띄워 찍기(comma 메모리 '화면 직접 확인')

## 겪은 것
- 폴더 이름에 점이 있으면(`comma0224.github.io`) Turbopack 이 `globals.css` 의 `@import "shadcn/tailwind.css"` 를 못 찾아 빌드가 멈춘다(12-05) — 그래서 로컬 폴더는 `~/projects/comma-tools`. 저장소 이름은 그대로
