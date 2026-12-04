# 옛 도구 분류표

옛 웹사이트 저장소 넷(comma_old4·comma_old3·comma-hub-web·comma_old)의 도구를 같은 기능끼리 한 줄로 묶고, GitHub Pages(정적 Next.js export)로 옮길 수 있는지 나눈 표다. 옛 코드는 읽기만 했다(2026-12-05).

- 기준은 comma_old4(가장 최근). old3·hub·old 의 같은 도구는 그 줄의 '옛 출처'에 붙였다. old3 의 이름 바뀐 도구도 old4 줄로 합쳤다.
- 출처 경로는 각 GitHub 저장소(comma0224/comma_old4 등) 안 경로. old3 의 `…` 는 `src/main/resources`. hub = comma-hub-web `src/app/tool/`, old = comma_old `src/main/resources/templates/addon/`.
- 줄 수: old4 는 도구 폴더의 .ts·.tsx·.css 합(공통 부품 제외), old3 는 템플릿 HTML + JS 합. 라이브러리는 old4 `next/package.json` 의 npm 이름, old3 는 CDN.
- old4 도구는 공통 부품에 기대므로 옮길 때 함께 다시 써야 한다: `components/tool`·`components/ui`(4,417줄), `lib/utils`(716줄), 메이플은 `lib/maple`(1,677줄)·`public/tool/maple-*` 자료.

## 요약

| 분류 | 개수 | 설명 |
|---|---:|---|
| 정적 | 200 | 브라우저만으로 됨(공개 API 바로 호출·이 브라우저 저장 포함) |
| 개발 참고(정적) | 87 | old3 에만 있던 개발 참고표 — 글·표 위주 |
| 학습(정적 가능, 조건부) | 70과목 | 아래 '학습' 참고 |
| 링크 | 9 | comma.rest 에 이미 있음 |
| 백엔드 | 5 | 우리 서버가 꼭 필요 |
| 관리(옮기지 않음) | 33 | STAFF·MASTER 도구 |

정적 묶음별: 메이플 14 · 계산·단위 21 · 금융·세금 20 · 건강·생활 25 · 텍스트·문서 25 · 이미지·미디어 25 · 개발 41 · 게임·놀이 29

## 정적

### 메이플 (14)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| maple-exp | 메이플 레벨업 계산기 | `comma_old4/next/app/tool/maple-exp/` |  | 1385 |  | 캐릭터 불러오기(maple-search CharacterLoad, 넥슨 API)는 빼고 손 입력 + comma.rest maple-search 링크. 자료 public/tool/maple-exp · 공통 lib/maple(1,677줄) 일부 |
| maple-starforce | 메이플 스타포스 계산기 | `comma_old4/next/app/tool/maple-starforce/` |  | 780 |  | 공통 lib/maple(1,677줄) 일부 |
| maple-ability | 메이플 어빌리티 계산기 | `comma_old4/next/app/tool/maple-ability/` |  | 1549 |  | 공통 lib/maple(1,677줄) 일부 |
| maple-scroll | 메이플 주문서 기대값 계산기 | `comma_old4/next/app/tool/maple-scroll/` |  | 753 |  | 공통 lib/maple(1,677줄) 일부 |
| maple-cube | 메이플 큐브 기대값 계산기 | `comma_old4/next/app/tool/maple-cube/` |  | 616 |  | 큐브 확률표 public/tool/maple-cube 1.4MB(lib/maple/cube) · 공통 lib/maple(1,677줄) 일부 |
| maple-flame | 메이플 추가옵션 기대값 계산기 | `comma_old4/next/app/tool/maple-flame/` |  | 368 |  | 공통 lib/maple(1,677줄) 일부 |
| maple-boss | 메이플 결정석 수익 계산기 | `comma_old4/next/app/tool/maple-boss/` |  | 145 |  | 자료 public/tool/maple-boss · 공통 lib/maple(1,677줄) 일부 |
| maple-genesis | 메이플 제네시스 해방 계산기 | `comma_old4/next/app/tool/maple-genesis/` |  | 203 |  | 공통 lib/maple(1,677줄) 일부 |
| maple-destiny | 메이플 데스티니 해방 계산기 | `comma_old4/next/app/tool/maple-destiny/` |  | 25 |  | maple-genesis 의 LiberationCalc 를 씀 · 공통 lib/maple(1,677줄) 일부 |
| maple-symbol | 메이플 심볼 계산기 | `comma_old4/next/app/tool/maple-symbol/` |  | 415 |  | 캐릭터 불러오기(넥슨 API)는 빼고 손 입력. 자료 public/tool/maple-symbol · 공통 lib/maple(1,677줄) 일부 |
| maple-hyper | 메이플 하이퍼스탯 계산기 | `comma_old4/next/app/tool/maple-hyper/` |  | 207 |  | 캐릭터 불러오기(넥슨 API)는 빼고 손 입력 · 공통 lib/maple(1,677줄) 일부 |
| maple-hunt-timer | 메이플 사냥 타이머 | `comma_old4/next/app/tool/maple-hunt-timer/` |  | 247 |  | stopwatch-timer 의 time.ts 를 씀 · 공통 lib/maple(1,677줄) 일부 |
| maple-todo | 메이플 할 일 체크리스트 | `comma_old4/next/app/tool/maple-todo/` |  | 406 |  | 공통 lib/maple(1,677줄) 일부 |
| maple-weekly | 메이플 주간퀘 도우미 | `comma_old4/next/app/tool/maple-weekly/` |  | 221 |  | 인벤 링크만 · 공통 lib/maple(1,677줄) 일부 |

### 계산·단위 (21)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| date-calculator | 날짜 계산기 | `comma_old4/next/app/tool/date-calculator/` | old3 d-day, old3 korean-age | 328 |  |  |
| percent-calculator | 퍼센트 계산기 | `comma_old4/next/app/tool/percent-calculator/` |  | 105 |  |  |
| unit-converter | 단위 변환기 | `comma_old4/next/app/tool/unit-converter/` | old3 area-converter | 281 |  |  |
| discharge-date | 전역일 계산기 | `comma_old4/next/app/tool/discharge-date/` |  | 106 |  |  |
| radix-converter | 진수 변환기 | `comma_old4/next/app/tool/radix-converter/` | old3 radix-converter | 142 |  |  |
| world-clock | 세계 시각 | `comma_old4/next/app/tool/world-clock/` | old3 time-difference, old3 world-clock | 217 |  |  |
| number-to-korean | 숫자 한글 변환 | `comma_old4/next/app/tool/number-to-korean/` |  | 145 |  |  |
| gpa-calculator | 학점 계산기 | `comma_old4/next/app/tool/gpa-calculator/` |  | 152 |  |  |
| rounding-calculator | 원단위 절사 계산기 | `comma_old4/next/app/tool/rounding-calculator/` | old3 rounding-calculator | 84 |  |  |
| shoe-size | 신발 사이즈 변환기 | `comma_old4/next/app/tool/shoe-size/` | old3 shoe-size | 96 |  |  |
| annual-leave | 연차 계산기 | `comma_old4/next/app/tool/annual-leave/` |  | 99 |  |  |
| time-calculator | 시간 계산기 | `comma_old4/next/app/tool/time-calculator/` |  | 202 |  |  |
| zodiac | 띠·별자리 계산기 | `comma_old4/next/app/tool/zodiac/` |  | 116 |  |  |
| microwave-time | 전자레인지 시간 변환 | `comma_old4/next/app/tool/microwave-time/` |  | 96 |  |  |
| average-calculator | 평균·통계 계산기 | `comma_old4/next/app/tool/average-calculator/` |  | 108 |  |  |
| fraction-calculator | 분수 계산기 | `comma_old4/next/app/tool/fraction-calculator/` |  | 161 |  |  |
| gcd-lcm | 최대공약수·최소공배수 | `comma_old4/next/app/tool/gcd-lcm/` |  | 143 |  |  |
| ratio-calculator | 비례식 계산기 | `comma_old4/next/app/tool/ratio-calculator/` |  | 99 |  |  |
| lunar-converter | 음력 변환기 | `comma_old4/next/app/tool/lunar-converter/` |  | 201 | korean-lunar-calendar |  |
| school-grade | 내신 등급 계산기 | `comma_old4/next/app/tool/school-grade/` |  | 133 |  |  |
| discount-calculator | 할인율 계산기 | `comma_old3/…/templates/addon/discount-calculator.html` + `static/scripts/addon/discount-calculator.js` | old3 discount-calculator | 246 |  |  |

### 금융·세금 (20)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| loan-calculator | 대출 이자 계산기 | `comma_old4/next/app/tool/loan-calculator/` |  | 181 |  |  |
| parttime-pay | 알바 급여 계산기 | `comma_old4/next/app/tool/parttime-pay/` | old3 hourly-to-monthly, old3 parttime-pay | 100 |  |  |
| severance-pay | 퇴직금 계산기 | `comma_old4/next/app/tool/severance-pay/` |  | 95 |  |  |
| salary-calculator | 연봉 실수령액 계산기 | `comma_old4/next/app/tool/salary-calculator/` |  | 864 |  |  |
| savings-calculator | 적금·예금 이자 계산기 | `comma_old4/next/app/tool/savings-calculator/` | old3 savings-calculator | 160 |  |  |
| dutch-pay | 더치페이 계산기 | `comma_old4/next/app/tool/dutch-pay/` | old3 dutch-pay | 161 |  |  |
| vat-calculator | 부가세 계산기 | `comma_old4/next/app/tool/vat-calculator/` |  | 89 |  |  |
| brokerage-fee | 중개수수료 계산기 | `comma_old4/next/app/tool/brokerage-fee/` |  | 125 |  |  |
| rent-conversion | 전월세 전환 계산기 | `comma_old4/next/app/tool/rent-conversion/` |  | 120 |  |  |
| compound-interest | 복리 계산기 | `comma_old4/next/app/tool/compound-interest/` | old3 compound-interest | 141 |  |  |
| stock-average | 주식 평단가 계산기 | `comma_old4/next/app/tool/stock-average/` |  | 130 |  |  |
| fuel-cost | 유류비 계산기 | `comma_old4/next/app/tool/fuel-cost/` |  | 82 |  |  |
| margin-calculator | 마진율 계산기 | `comma_old4/next/app/tool/margin-calculator/` |  | 134 |  |  |
| prepayment-fee | 중도상환수수료 계산기 | `comma_old4/next/app/tool/prepayment-fee/` |  | 109 |  |  |
| exchange-rate | 환율 계산기 | `comma_old4/next/app/tool/exchange-rate/` |  | 339 |  | api.frankfurter.dev(+ 예비 open.er-api.com) 바로 호출 |
| electricity-bill | 전기요금 계산기 | `comma_old4/next/app/tool/electricity-bill/` |  | 167 |  |  |
| unemployment-benefit | 실업급여 계산기 | `comma_old4/next/app/tool/unemployment-benefit/` |  | 114 |  |  |
| year-end-tax | 연말정산 계산기 | `comma_old4/next/app/tool/year-end-tax/` |  | 253 |  |  |
| car-tax | 자동차 취득세 계산기 | `comma_old4/next/app/tool/car-tax/` |  | 89 |  |  |
| subscription-score | 청약 가점 계산기 | `comma_old4/next/app/tool/subscription-score/` |  | 97 |  |  |

### 건강·생활 (25)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| bmi-calculator | BMI·기초대사량 계산기 | `comma_old4/next/app/tool/bmi-calculator/` | old3 bmi-calc, old3 bmr-calculator, old3 ideal-weight | 137 |  |  |
| due-date | 출산 예정일 계산기 | `comma_old4/next/app/tool/due-date/` |  | 110 |  |  |
| alcohol-calculator | 알코올 분해 시간 계산기 | `comma_old4/next/app/tool/alcohol-calculator/` | old3 alcohol-amount | 164 |  |  |
| white-noise | 백색소음 | `comma_old4/next/app/tool/white-noise/` | old3 white-noise-player | 184 |  |  |
| period-calculator | 생리 주기 계산기 | `comma_old4/next/app/tool/period-calculator/` |  | 107 |  |  |
| metronome | 메트로놈 | `comma_old4/next/app/tool/metronome/` |  | 198 |  |  |
| pomodoro | 뽀모도로 타이머 | `comma_old4/next/app/tool/pomodoro/` |  | 208 |  |  |
| name-compatibility | 이름 궁합 | `comma_old4/next/app/tool/name-compatibility/` |  | 100 |  |  |
| step-counter | 걸음 수 변환기 | `comma_old4/next/app/tool/step-counter/` | old3 step-counter | 90 |  |  |
| water-intake | 물 섭취량 계산기 | `comma_old4/next/app/tool/water-intake/` | old3 water-intake | 83 |  |  |
| running-pace | 러닝 페이스 계산기 | `comma_old4/next/app/tool/running-pace/` |  | 141 |  |  |
| exercise-calorie | 운동 칼로리 계산기 | `comma_old4/next/app/tool/exercise-calorie/` |  | 90 |  |  |
| countdown | 카운트다운 | `comma_old4/next/app/tool/countdown/` | old3 countdown | 176 |  |  |
| noise-meter | 소음 측정기 | `comma_old4/next/app/tool/noise-meter/` |  | 177 |  | 마이크 |
| vision-test | 시력·색각 검사 | `comma_old4/next/app/tool/vision-test/` |  | 371 |  |  |
| food-calorie | 음식 칼로리 계산기 | `comma_old4/next/app/tool/food-calorie/` |  | 204 |  |  |
| personality-test | 16유형 성격 검사 | `comma_old4/next/app/tool/personality-test/` | old3 mbti-test | 206 |  |  |
| mood-check | 마음 건강 자가 검사 | `comma_old4/next/app/tool/mood-check/` |  | 152 |  |  |
| bookmark-manager | 북마크 관리기 | `comma_old3/…/templates/addon/bookmark-manager.html` + `static/scripts/addon/bookmark-manager.js` | old3 bookmark-manager | 719 |  | localStorage·JSON 내보내기, 아이콘은 google.com/s2/favicons 그림 주소 |
| todo-list | 할 일 목록 | `comma_old3/…/templates/addon/todo-list.html` + `static/scripts/addon/todo-list.js` | old3 todo-list | 533 |  | localStorage |
| anxiety-test | 불안 유형 테스트 | `comma_old3/…/templates/addon/anxiety-type-test.html` + `static/scripts/addon/anxiety-type-test.js` | old3 anxiety-type-test | 433 |  | 20문항 |
| big5-test | BIG5 성격 테스트 | `comma_old3/…/templates/addon/big5-personality.html` + `static/scripts/addon/big5-personality.js` | old3 big5-personality | 520 |  | 25문항 |
| disc-test | DISC 성격 테스트 | `comma_old3/…/templates/addon/disc-test.html` + `static/scripts/addon/disc-test.js` | old3 disc-test | 607 |  | 20문항 |
| mental-age-test | 정신연령 테스트 | `comma_old3/…/templates/addon/mental-age-test.html` + `static/scripts/addon/mental-age-test.js` | old3 mental-age-test | 556 |  | 20문항 |
| social-test | 사회성 지수 테스트 | `comma_old3/…/templates/addon/social-index-test.html` + `static/scripts/addon/social-index-test.js` | old3 social-index-test | 535 |  | 15문항 |

### 텍스트·문서 (25)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| char-counter | 글자수 세기·원고지 매수 | `comma_old4/next/app/tool/char-counter/` | old3 char-counter | 174 |  |  |
| text-diff | 텍스트 비교 | `comma_old4/next/app/tool/text-diff/` |  | 283 |  |  |
| spreadsheet | 표 계산기 | `comma_old4/next/app/tool/spreadsheet/` |  | 2668 | xlsx | 옛 판은 회원이면 서버 보관(/api/me/sheets) → localStorage 만 |
| pdf-tool | PDF 도구 | `comma_old4/next/app/tool/pdf-tool/` | old3 image-to-pdf, old3 pdf-to-image | 895 | pdf-lib, pdfjs-dist | pdf-lib + pdfjs-dist(작업자 파일을 함께 내보내야 함) |
| text-tools | 텍스트 변환 | `comma_old4/next/app/tool/text-tools/` | old3 case-converter, old3 text-reverser | 184 |  |  |
| special-chars | 특수문자·이모지 | `comma_old4/next/app/tool/special-chars/` | old3 emoji-search, old3 special-chars | 801 |  |  |
| markdown-preview | 마크다운 미리보기 | `comma_old4/next/app/tool/markdown-preview/` | old3 markdown-to-html | 125 | dompurify, marked | marked + dompurify |
| unicode-inspector | 문자 코드 확인 | `comma_old4/next/app/tool/unicode-inspector/` |  | 180 |  |  |
| keyboard-converter | 한영 타자 변환 | `comma_old4/next/app/tool/keyboard-converter/` |  | 72 |  |  |
| name-romanizer | 이름 로마자 변환 | `comma_old4/next/app/tool/name-romanizer/` |  | 131 |  |  |
| morse-code | 모스 부호 변환기 | `comma_old4/next/app/tool/morse-code/` | old3 morse-code | 201 |  |  |
| nickname-generator | 닉네임 생성기 | `comma_old4/next/app/tool/nickname-generator/` | old3 nickname-generator | 96 |  |  |
| cipher-text | 텍스트 암호 변환 | `comma_old4/next/app/tool/cipher-text/` | old3 binary-text, old3 cipher-text | 216 |  |  |
| lorem-ipsum | 더미 글 생성기 | `comma_old4/next/app/tool/lorem-ipsum/` |  | 138 |  |  |
| fancy-text | 꾸밈 글꼴 변환 | `comma_old4/next/app/tool/fancy-text/` |  | 98 |  |  |
| list-converter | 목록 변환기 | `comma_old4/next/app/tool/list-converter/` | old3 remove-duplicate-words | 162 |  |  |
| string-escape | 문자열 이스케이프 | `comma_old4/next/app/tool/string-escape/` | old3 html-escape | 95 |  |  |
| markdown-table | 마크다운 표 만들기 | `comma_old4/next/app/tool/markdown-table/` |  | 103 |  |  |
| signature-pad | 전자 서명 만들기 | `comma_old4/next/app/tool/signature-pad/` |  | 165 |  |  |
| speech-to-text | 음성 받아쓰기 | `comma_old4/next/app/tool/speech-to-text/` |  | 504 | @huggingface/transformers | Whisper 모델을 Hugging Face 에서 받아 브라우저에서 — 모델 수십~수백 MB |
| text-to-speech | 글 읽어 주기 | `comma_old4/next/app/tool/text-to-speech/` | old3 tts | 195 |  | speechSynthesis(브라우저 음성) |
| ocr | 사진 글자 추출(OCR) | `comma_old4/next/app/tool/ocr/` | old3 ocr | 154 | tesseract.js | tesseract.js 언어 자료를 CDN 에서 받음 |
| dev-cheatsheet | 개발 참조표 | `comma_old4/next/app/tool/dev-cheatsheet/` | old3 ascii-table, old3 git-cheatsheet, old3 http-methods, old3 korean-regex-patterns, old3 sorting-algorithms | 253 |  | 시트 6개(ASCII·정렬·SQL·Git·정규식·HTTP 메서드) |
| spell-check | 자주 틀리는 맞춤법 찾기 | `comma_old4/next/app/tool/spell-check/` |  | 203 |  | 자체 목록 |
| notepad | 메모장 | `comma_old3/…/templates/addon/notepad.html` + `static/scripts/addon/notepad.js` | old3 notepad | 351 |  | 탭·자동 저장·마크다운, localStorage. comma.rest memo(서버)와 별개 |

### 이미지·미디어 (24)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| qr-code | QR코드 생성기 | `comma_old4/next/app/tool/qr-code/` | old3 qr-generator, old3 qr-style-editor, hub qr-code | 338 | qrcode |  |
| barcode-generator | 바코드 생성기 | `comma_old4/next/app/tool/barcode-generator/` | old3 barcode-generator, hub barcode-generator | 162 | jsbarcode |  |
| image-editor | 이미지 편집기 | `comma_old4/next/app/tool/image-editor/` |  | 2532 |  | 옛 판은 회원이면 서버 보관(/api/me/image-edits) → IndexedDB 만 남김. 이미지 편집기 중 가장 큼(2,500줄) |
| image-converter | 이미지 변환기 | `comma_old4/next/app/tool/image-converter/` | old3 image-compressor, old3 image-converter, old3 image-resizer, hub image-converter | 561 |  |  |
| color-converter | 색상 변환기 | `comma_old4/next/app/tool/color-converter/` | old3 color-converter | 196 |  |  |
| css-generator | CSS 그라디언트·그림자 | `comma_old4/next/app/tool/css-generator/` | old3 box-shadow-gen, old3 css-gradient | 145 |  |  |
| qr-scanner | QR코드 읽기 | `comma_old4/next/app/tool/qr-scanner/` |  | 253 | jsqr | 카메라(jsqr) |
| color-to-transparent | 배경색 투명하게 | `comma_old4/next/app/tool/color-to-transparent/` |  | 181 |  |  |
| image-mosaic | 사진 모자이크 | `comma_old4/next/app/tool/image-mosaic/` |  | 219 |  |  |
| image-color-picker | 이미지 색 추출 | `comma_old4/next/app/tool/image-color-picker/` | old3 color-picker | 172 |  |  |
| favicon-generator | 파비콘 생성기 | `comma_old4/next/app/tool/favicon-generator/` | old3 favicon-generator | 235 |  |  |
| image-text | 사진에 글자 넣기 | `comma_old4/next/app/tool/image-text/` | old3 image-text-overlay | 175 |  |  |
| svg-converter | SVG 변환기 | `comma_old4/next/app/tool/svg-converter/` | old3 svg-to-png | 214 |  |  |
| image-merge | 사진 이어 붙이기 | `comma_old4/next/app/tool/image-merge/` |  | 228 |  |  |
| screen-recorder | 화면 녹화 | `comma_old4/next/app/tool/screen-recorder/` |  | 145 |  | getDisplayMedia |
| voice-recorder | 녹음기 | `comma_old4/next/app/tool/voice-recorder/` |  | 173 |  |  |
| color-palette | 색 팔레트 생성기 | `comma_old4/next/app/tool/color-palette/` |  | 195 |  |  |
| placeholder-image | 더미 이미지 생성기 | `comma_old4/next/app/tool/placeholder-image/` | old3 transparent-png | 140 |  |  |
| background-remover | 사진 배경 제거 | `comma_old4/next/app/tool/background-remover/` |  | 306 | @huggingface/transformers | Hugging Face 에서 모델을 받아 브라우저(WebGPU/wasm)에서 돌림 — 처음 받기 수십 MB |
| gif-maker | GIF 만들기 | `comma_old4/next/app/tool/gif-maker/` | old3 gif-maker | 412 | gifenc |  |
| id-photo | 증명사진 만들기 | `comma_old4/next/app/tool/id-photo/` |  | 395 |  |  |
| ascii-art | 아스키 아트 만들기 | `comma_old4/next/app/tool/ascii-art/` | old3 ascii-art | 196 | figlet, Shadow | figlet 글꼴 12개 |
| mermaid | Mermaid 다이어그램 | `comma_old4/next/app/tool/mermaid/` |  | 231 | mermaid | mermaid(큼 — 동적 import) |
| erd-generator | ERD 생성기 | `comma_old4/next/app/tool/erd-generator/` | old3 erd-generator | 257 |  |  |

### 개발 (41)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| base64 | Base64 변환기 | `comma_old4/next/app/tool/base64/` | old3 base64-encoder, hub base64 | 122 |  |  |
| url-converter | URL 변환기 | `comma_old4/next/app/tool/url-converter/` | old3 url-encoder, hub url-converter | 101 |  |  |
| sha256-generator | 해시·HMAC 생성기 | `comma_old4/next/app/tool/sha256-generator/` | hub sha256-generator | 144 |  |  |
| jwt-decoder | JWT 디코더·생성기 | `comma_old4/next/app/tool/jwt-decoder/` | old3 jwt-decoder, hub jwt-decoder | 320 |  |  |
| data-converter | 데이터 변환기 | `comma_old4/next/app/tool/data-converter/` | old3 csv-to-json, old3 xlsx-to-json, old3 xml-to-json, old3 yaml-to-json, hub data-converter | 369 | xlsx |  |
| ip-lookup | IP 조회 | `comma_old4/next/app/tool/ip-lookup/` | old3 ip-lookup, hub ip-lookup | 152 |  | ipwho.is 를 브라우저에서 바로(열쇠 없음, CORS 허용), 지도는 openstreetmap 링크 |
| json-formatter | JSON 포맷터 | `comma_old4/next/app/tool/json-formatter/` | old3 json-formatter, old3 json-viewer | 218 |  |  |
| timestamp-converter | 타임스탬프 변환기 | `comma_old4/next/app/tool/timestamp-converter/` |  | 155 |  |  |
| regex-tester | 정규식 테스트 | `comma_old4/next/app/tool/regex-tester/` | old3 regex-tester | 236 |  |  |
| cron-parser | Cron 해석기 | `comma_old4/next/app/tool/cron-parser/` | old3 cron-builder | 431 |  |  |
| uuid-generator | UUID 생성기 | `comma_old4/next/app/tool/uuid-generator/` | old3 uuid-generator | 128 |  |  |
| password-generator | 비밀번호 생성기 | `comma_old4/next/app/tool/password-generator/` |  | 150 |  |  |
| dns-lookup | DNS 조회 | `comma_old4/next/app/tool/dns-lookup/` |  | 140 |  | Cloudflare DoH JSON(cloudflare-dns.com/dns-query) 바로 호출 |
| cert-decoder | 인증서 디코더 | `comma_old4/next/app/tool/cert-decoder/` |  | 387 |  |  |
| cidr-calculator | CIDR 계산기 | `comma_old4/next/app/tool/cidr-calculator/` |  | 270 |  |  |
| sql-formatter | SQL 포맷터 | `comma_old4/next/app/tool/sql-formatter/` |  | 162 | sql-formatter |  |
| http-status | HTTP 상태 코드·포트 | `comma_old4/next/app/tool/http-status/` | old3 http-status, old3 port-reference | 252 |  |  |
| device-test | 화면·마이크·웹캠 테스트 | `comma_old4/next/app/tool/device-test/` |  | 491 |  | 카메라·마이크 권한(https 필요 — github.io 는 https) |
| json-to-type | JSON 타입 생성기 | `comma_old4/next/app/tool/json-to-type/` |  | 207 |  |  |
| chmod-calculator | chmod 계산기 | `comma_old4/next/app/tool/chmod-calculator/` |  | 244 |  |  |
| user-agent | 브라우저 정보 | `comma_old4/next/app/tool/user-agent/` |  | 139 |  |  |
| url-parser | URL 분석기 | `comma_old4/next/app/tool/url-parser/` |  | 108 |  |  |
| properties-yaml | properties ↔ YAML 변환기 | `comma_old4/next/app/tool/properties-yaml/` |  | 296 |  |  |
| keyboard-test | 키보드 테스트 | `comma_old4/next/app/tool/keyboard-test/` |  | 177 |  |  |
| fake-data | 테스트 데이터 생성기 | `comma_old4/next/app/tool/fake-data/` |  | 157 |  |  |
| hex-viewer | 파일 헥사 보기 | `comma_old4/next/app/tool/hex-viewer/` |  | 136 |  |  |
| password-strength | 비밀번호 안전 확인 | `comma_old4/next/app/tool/password-strength/` | old3 brute-force | 169 |  |  |
| sql-insert | SQL INSERT 생성기 | `comma_old4/next/app/tool/sql-insert/` |  | 95 |  |  |
| json-diff | JSON 비교 | `comma_old4/next/app/tool/json-diff/` |  | 130 |  |  |
| meta-tag-generator | 메타 태그 생성기 | `comma_old4/next/app/tool/meta-tag-generator/` |  | 105 |  |  |
| log-analyzer | nginx 로그 분석기 | `comma_old4/next/app/tool/log-analyzer/` |  | 281 |  | 파일을 브라우저에서 읽기만 |
| totp-generator | OTP 코드 생성기 | `comma_old4/next/app/tool/totp-generator/` |  | 235 |  |  |
| html-to-jsx | HTML → JSX 변환기 | `comma_old4/next/app/tool/html-to-jsx/` |  | 177 |  |  |
| mouse-test | 마우스 테스트 | `comma_old4/next/app/tool/mouse-test/` |  | 121 |  |  |
| htpasswd | htpasswd 생성기 | `comma_old4/next/app/tool/htpasswd/` |  | 263 | bcryptjs |  |
| docker-compose | docker run → compose 변환기 | `comma_old4/next/app/tool/docker-compose/` |  | 73 | composerize |  |
| curl-converter | curl 변환기 | `comma_old4/next/app/tool/curl-converter/` |  | 94 | curlconverter |  |
| js-minifier | JS 압축기 | `comma_old4/next/app/tool/js-minifier/` |  | 96 | terser |  |
| speed-test | 인터넷 속도 측정 | `comma_old4/next/app/tool/speed-test/` | old3 speed-test | 134 | @cloudflare/speedtest | Cloudflare 속도 측정 서버 |
| time-sync | 표준시 확인·시계 오차 | `comma_old4/next/app/tool/time-sync/` |  | 116 |  | speed.cloudflare.com/__down 응답 시각으로 오차 계산 |
| api-tester | REST API 테스터 | `comma_old4/next/app/tool/api-tester/` | old3 api-tester | 281 |  | 남의 API 는 CORS 를 허용한 곳만 됨(서버 중계 없음 — 옛 판도 같음) |

### 게임·놀이 (29)

| slug | 이름 | 기준 출처 | 옛 출처 | 줄 수 | 라이브러리 | 메모 |
|---|---|---|---|---:|---|---|
| random-picker | 랜덤 뽑기 | `comma_old4/next/app/tool/random-picker/` | old3 random-number | 160 |  |  |
| ladder-game | 사다리타기 | `comma_old4/next/app/tool/ladder-game/` |  | 257 |  |  |
| lotto-generator | 로또 번호 생성기 | `comma_old4/next/app/tool/lotto-generator/` |  | 149 |  |  |
| pinball | 핀볼 추첨 | `comma_old4/next/app/tool/pinball/` | old3 pinball | 750 | matter-js | 물리 엔진 matter-js |
| typing-practice | 타자 연습 | `comma_old4/next/app/tool/typing-practice/` |  | 1132 |  | 글 자료가 코드 안에(1,100줄) |
| reaction-test | 반응속도·클릭 테스트 | `comma_old4/next/app/tool/reaction-test/` | old3 click-speed, old3 reaction-test, old reaction-rate | 246 |  |  |
| game-2048 | 2048 | `comma_old4/next/app/tool/game-2048/` | old3 2048 | 276 |  |  |
| number-baseball | 숫자야구 | `comma_old4/next/app/tool/number-baseball/` | old3 number-baseball | 183 |  |  |
| korean-wordle | 한글 워들 | `comma_old4/next/app/tool/korean-wordle/` |  | 229 |  | → `word-guess` 의 한글 |
| roulette | 돌림판 | `comma_old4/next/app/tool/roulette/` |  | 178 |  |  |
| dice-coin | 주사위·동전 던지기 | `comma_old4/next/app/tool/dice-coin/` | old3 coin-flip, old3 dice-roller | 171 |  |  |
| minesweeper | 지뢰찾기 | `comma_old4/next/app/tool/minesweeper/` |  | 248 |  |  |
| snake | 스네이크 | `comma_old4/next/app/tool/snake/` | old3 snake | 224 |  |  |
| breakout | 벽돌깨기 | `comma_old4/next/app/tool/breakout/` | old3 breakout | 290 |  |  |
| omok | 오목 | `comma_old4/next/app/tool/omok/` | old3 omok | 294 |  |  |
| draw-circle | 원 그리기 | `comma_old4/next/app/tool/draw-circle/` | old3 draw-circle | 194 |  |  |
| chosung-quiz | 초성 퀴즈 | `comma_old4/next/app/tool/chosung-quiz/` | old3 chosung-quiz | 294 |  |  |
| tic-tac-toe | 틱택토 | `comma_old4/next/app/tool/tic-tac-toe/` | old3 tic-tac-toe | 159 |  |  |
| runner-game | 점프 달리기 | `comma_old4/next/app/tool/runner-game/` | old3 runner-game | 213 |  |  |
| falling-blocks | 블록 쌓기 | `comma_old4/next/app/tool/falling-blocks/` |  | 311 |  |  |
| sudoku | 스도쿠 | `comma_old4/next/app/tool/sudoku/` |  | 247 |  |  |
| bluescreen | 블루스크린 체험 | `comma_old4/next/app/tool/bluescreen/` | old3 windows-bluescreen | 116 |  |  |
| one-to-fifty | 1to50 | `comma_old4/next/app/tool/one-to-fifty/` | old one-to-fifty | 156 |  |  |
| memory-card | 카드 짝 맞추기 | `comma_old4/next/app/tool/memory-card/` |  | 149 |  |  |
| aim-trainer | 에임 연습 | `comma_old4/next/app/tool/aim-trainer/` |  | 138 |  |  |
| mental-math | 암산 게임 | `comma_old4/next/app/tool/mental-math/` |  | 200 |  |  |
| word-chain | 끝말잇기 | `comma_old4/next/app/tool/word-chain/` |  | 262 |  | 단어 목록 public/tool/word-chain 1.7MB 를 받아 씀 |
| world-population | 세계 인구 | `comma_old4/next/app/tool/world-population/` | old3 world-population | 248 |  | api.worldbank.org 바로 호출 |
| wordle | 영어 워들 | `comma_old3/…/templates/addon/wordle.html` + `static/scripts/addon/wordle.js` | old3 wordle | 487 |  | → `word-guess` 의 English (게임 이름을 쓰지 않게 '낱말 맞히기' 하나로 합침) |

### 개발 참고 (87)

old3 에만 있던 참고표(old4 로 넘어오며 빠짐). 출처는 모두 `comma_old3/…/templates/addon/{slug}.html`(+ 몇은 `static/scripts/addon/{slug}.js` — 30줄 안팎은 검색·복사용 공통 스크립트). 라이브러리 없음. slug 는 old3 이름 그대로. 옛 판 SEO 문서라 길다 — 옮길 땐 내용을 검토해 고친다(옛 내용이 틀렸을 수 있음).

| slug | 이름 | 줄 수 |
|---|---|---:|
| api-paradigm-comparison | REST vs GraphQL vs gRPC 비교 | 343 |
| aws-core-services | AWS 핵심 서비스 참조표 | 927 |
| bfs-vs-dfs | BFS vs DFS 비교 | 255 |
| big-o-complexity | Big-O 시간복잡도 참조표 | 274 |
| cicd-pipeline-stages | CI/CD 파이프라인 단계 정리 | 677 |
| cookie-security-attributes | Cookie 보안 속성 참조표 | 275 |
| cors-options | CORS 설정 옵션 참조표 | 336 |
| css-flexbox-reference | CSS Flexbox 속성 참조표 | 549 |
| css-grid-reference | CSS Grid 속성 참조표 | 724 |
| css-selectors | CSS 선택자 참조표 | 454 |
| data-structure-guide | 자료구조 선택 가이드 | 236 |
| dns-record-types | DNS 레코드 종류 참조표 | 404 |
| docker-commands | Docker 자주 쓰는 명령어 참조표 | 798 |
| dockerfile-directives | Dockerfile 지시어 참조표 | 534 |
| dp-patterns | 동적 프로그래밍 패턴 정리 | 423 |
| encryption-algorithms | 암호화 알고리즘 비교표 | 339 |
| git-branching-strategies | Git 브랜치 전략 비교표 | 482 |
| git-commands-by-level | Git 명령어 레벨별 참조표 | 735 |
| gradle-build-script | Gradle 빌드 스크립트 참조표 | 356 |
| html-semantic-tags | HTML 시맨틱 태그 참조표 | 480 |
| http-cache-headers | HTTP 캐시 헤더 설정 참조표 | 524 |
| http-headers | HTTP 헤더 모음 | 512 |
| https-tls-flow | HTTPS·TLS 동작 흐름 정리 | 415 |
| intellij-shortcuts | IntelliJ IDEA 단축키 모음 | 555 |
| java-access-modifiers | Java 접근 제어자 참조표 | 234 |
| java-collections | Java Collections Framework 비교표 | 422 |
| java-design-patterns | Java 디자인 패턴 참조표 | 674 |
| java-exception-hierarchy | Java 예외 계층 구조 참조표 | 522 |
| java-functional-interfaces | Java 함수형 인터페이스 참조표 | 496 |
| java-gc-types | Java GC 종류 비교표 | 573 |
| java-generics-wildcards | Java 제네릭·와일드카드 정리 | 332 |
| java-optional | Java Optional 사용법 정리 | 515 |
| java-primitive-types | Java 기본 자료형 참조표 | 194 |
| java-stream-api | Java Stream API 메서드 모음 | 598 |
| java-string-methods | Java String 메서드 모음 | 962 |
| java-threading-keywords | Java 멀티스레딩 키워드 정리 | 653 |
| java-type-comparison | Java 기본형 vs 참조형 비교표 | 398 |
| jpa-n-plus-one | JPA N+1 문제 해결 방법 정리 | 254 |
| jpa-query-comparison | JPA 쿼리 방식 비교 | 241 |
| js-array-methods | JavaScript Array 메서드 모음 | 430 |
| js-async-patterns | JavaScript Promise·async/await 패턴 정리 | 356 |
| js-event-propagation | JavaScript 이벤트 버블링·캡처링 정리 | 283 |
| js-events | JavaScript 이벤트 목록 | 476 |
| js-module-systems | JavaScript 모듈 시스템 비교표 | 282 |
| junit5-annotations | JUnit5 어노테이션 참조표 | 418 |
| jwt-structure | JWT 구조 및 클레임 참조표 | 329 |
| korean-oauth-providers | 소셜 로그인 OAuth 제공사 비교 | 265 |
| korean-pg-comparison | 국내 PG사 비교 | 267 |
| korean-public-apis | 한국 공공 API 목록 | 527 |
| layered-architecture | 레이어드 아키텍처 계층 정리 | 294 |
| linux-commands | Linux 자주 쓰는 명령어 참조표 | 857 |
| lombok-annotations | Lombok 어노테이션 참조표 | 367 |
| maven-dependency-scopes | Maven Dependency Scope 비교표 | 194 |
| message-queue-comparison | 메시지 큐 종류 비교 | 435 |
| mockito-methods | Mockito 메서드 참조표 | 493 |
| msa-vs-monolith | MSA vs 모놀리식 비교 | 302 |
| mvc-mvp-mvvm | MVC vs MVP vs MVVM 비교 | 242 |
| mysql-functions | MySQL 자주 쓰는 함수 모음 | 636 |
| naver-search-api | Naver Search API 참조표 | 418 |
| nginx-directives | Nginx 설정 지시어 참조표 | 942 |
| oauth2-flows | OAuth 2.0 플로우 비교표 | 365 |
| owasp-top10 | OWASP Top 10 보안 취약점 참조표 | 243 |
| realtime-communication-types | WebSocket vs SSE vs Polling 비교표 | 320 |
| rest-api-design-checklist | REST API 설계 원칙 체크리스트 | 282 |
| solid-principles | SOLID 원칙 참조표 | 267 |
| spring-annotations | Spring 핵심 어노테이션 모음 | 642 |
| spring-aop-glossary | Spring AOP 용어 참조표 | 686 |
| spring-bean-scopes | Spring Bean 스코프 참조표 | 265 |
| spring-boot-autoconfigure | Spring Boot 자동설정 원리 흐름 | 408 |
| spring-boot-properties | Spring Boot application.properties 주요 설정 참조표 | 1107 |
| spring-di-methods | Spring DI 방식 비교표 | 255 |
| spring-events | Spring 이벤트 발행·구독 패턴 | 513 |
| spring-exception-handling | Spring 예외 처리 방법 비교 | 457 |
| spring-jpa-annotations | Spring Data JPA 어노테이션 모음 | 740 |
| spring-mvc-annotations | Spring MVC 요청 매핑 어노테이션 정리 | 473 |
| spring-security-auth-flow | Spring Security 인증 흐름 | 403 |
| spring-security-filters | Spring Security 필터 체인 정리 | 409 |
| spring-test-annotations | Spring Boot 테스트 어노테이션 정리 | 377 |
| spring-transactional | Spring @Transactional 옵션 정리 | 386 |
| sql-aggregate-functions | SQL 집계 함수 참조표 | 582 |
| sql-index-strategy | SQL 인덱스 전략 | 348 |
| sql-isolation-levels | SQL 트랜잭션 격리 수준 참조표 | 213 |
| sql-join-types | SQL JOIN 종류 비교표 | 218 |
| sql-mysql-datatypes | MySQL 데이터 타입 비교표 | 339 |
| test-types-comparison | 테스트 종류 비교표 | 237 |
| web-attack-comparison | XSS vs CSRF vs SQL Injection 비교표 | 353 |
| web-storage-comparison | Web Storage·Cookie 비교표 | 265 |

dev-cheatsheet(개발 묶음)이 이미 흡수한 old3 참고표: ascii-table · sorting-algorithms · git-cheatsheet · http-methods · korean-regex-patterns(일부). SQL 시트는 sql-* 참고표와 겹친다.

## 링크 (9)

| old4 id | 이름 | comma.rest 도구 | 옛 출처 |
|---|---|---|---|
| maple-log | 메이플 로그 | maple-log |  |
| maple-search | 메이플 서치 | maple-search | hub maple, old character-inquiry |
| maple-mvp | 메이플 MVP작 계산기 | maple-mvp |  |
| calculator | 계산기·공학용 계산기 | calculator (공학용 모드는 comma.rest 에 없음) | old3 calc, hub calculator, old calc |
| stopwatch-timer | 스톱워치·타이머 | stopwatch · timer | old3 stopwatch, hub stopwatch-timer |
| weather | 날씨 | weather |  |
| maple-plan | 메이플 플랜 | maple-plan |  |
| maple-crystal | 메이플 결정석 90 배치 | maple-plan (보스 계획 안 결정석 배치 crystal.ts) |  |

## 백엔드 (5)

| slug | 이름 | 필요한 이유 | 출처 |
|---|---|---|---|
| maple-dpm | 메이플 DPM | DPM 계산이 서버 엔진(직업·게임 자료 comma-data/maple)에서 돈다 — 화면은 /maple-dpm/jobs·dist·optimize 결과만 그림, 헥사 매트릭스는 넥슨 API | `comma_old4/next/app/tool/maple-dpm/` |
| maple-stats | 메이플 통계 | 예약 작업이 모은 랭킹·직업 통계(/maple/stats)를 읽음 | `comma_old4/next/app/tool/maple-stats/` |
| maple-guild | 메이플 길드 조회 | 넥슨 Open API 열쇠(길드 id·basic) + 길드원 그림 /maple/looks | `comma_old4/next/app/tool/maple-guild/` |
| voice-conversion | 음성 변환 | GPU 음성 변환 서버(/voice/queue) — comma.rest 는 MASTER voice-ai 로 이어짐 | `comma_old4/next/app/tool/voice-conversion/` (옛: old3 voice-convert, hub voice-conversion) |
| maple-invest | 메이플 투자 추천 | 캐릭터 장비를 넥슨 API(회원 열쇠, maple-plan loadAccount)로 불러와 추천 | `comma_old4/next/app/tool/maple-invest/` |

## 관리 — 옮기지 않음 (33)

| old4 id | 이름 | comma.rest 대응 |
|---|---|---|
| tool-manage | 도구 관리 | tool-admin |
| tool-stats | 도구 사용 통계 |  |
| community-manage | 커뮤니티 관리 |  |
| member-manage | 회원 관리 |  |
| shop-manage | 상점 관리 |  |
| components | 컴포넌트 |  |
| color-preview | 색상 시안 |  |
| notepad | 메모장 (+ hub notepad) | memo |
| calendar | 캘린더 (+ hub calendar) | calendar |
| mail | 메일 | mail |
| storage | 저장소 | storage |
| music | 뮤직 | music |
| comic | 만화 | comic |
| image-gen | 이미지 생성 | image-ai |
| model-train | 음성 모델 | voice-ai |
| voice | 사이트 음성 | voice-ai |
| maple-wz | 메이플 게임 자료 |  |
| maple-price | 메이플 시세 |  |
| lol | 롤 전적검색 |  |
| ai | AI | chat-ai |
| wiki | 위키 | wiki |
| alarm | 알람 | alarm |
| phone | 휴대폰 | phone |
| maple-names | 메이플 2글자 |  |
| staff-manage | STAFF 관리 |  |
| staff-logs | STAFF 활동 기록 |  |
| schedules | 예약 작업 |  |
| server-status | 서버 상태 | server-status |
| ops-stats | 운영 통계 |  |
| backups | 백업 |  |
| deploys | 반영 | deploys |
| android-app | 안드로이드 앱 | apps |
| windows-app | 윈도우 앱 | apps |

## 학습 (70과목)

화면은 하나 `comma_old4/next/app/tool/study/`(854줄 — marked·dompurify·katex, 수식 과목은 KaTeX), 자료는 `comma_old4/spring/src/main/resources/study{,-math,-en,-ja}/{과목}/{nn}.md`(설명)·`{nn}.json`(문제) + `subjects.json`(목차). 모두 약 50MB(개발 19MB · 수학 5MB · 영어 9.7MB · 일본어 17MB).

정적으로 옮기면: 채점을 서버가 하지 않아 정답이 브라우저로 내려간다(시험은 '연습'이 됨 — 정답 숨김·보기 섞기는 겉모양뿐), 진도·오답 노트는 이 브라우저(localStorage)에만 남는다. 50MB 를 한 번에 싣지 말고 목차마다 따로 받게 나눠야 한다(설명 글은 미리 구운 HTML 로 — 검색 유입).

| slug | 과목 | 자료 폴더 | 목차 수 | 크기 |
|---|---|---|---:|---:|
| kana-study | 히라가나·가타카나 | tudy/tudy | ? | 0KB |
| study-math | 이산수학·컴퓨터공학 수학 | study/math | 12 | 480KB |
| study-lang | 프로그래밍 언어·객체지향 | study/lang | 12 | 544KB |
| study-ds | 자료구조·알고리즘 | study/ds | 14 | 596KB |
| study-arch | 컴퓨터구조 | study/arch | 11 | 552KB |
| study-os | 운영체제 | study/os | 11 | 504KB |
| study-linux | 리눅스·시스템 프로그래밍 | study/linux | 12 | 480KB |
| study-net | 네트워크 | study/net | 13 | 540KB |
| study-db | 데이터베이스 | study/db | 12 | 444KB |
| study-sec | 정보보안 | study/sec | 12 | 572KB |
| study-dist | 분산 시스템·클라우드 | study/dist | 12 | 560KB |
| study-ml | 머신러닝·딥러닝 기초 | study/ml | 15 | 552KB |
| study-web | 웹 개발 실무 | study/web | 16 | 628KB |
| study-devops | 데브옵스·운영 | study/devops | 13 | 524KB |
| study-swe | 소프트웨어 공학·Git | study/swe | 11 | 432KB |
| study-py | 파이썬 기초 | study/py | 12 | 464KB |
| study-ai | AI 활용·LLM | study/ai | 12 | 512KB |
| study-law | 웹서비스 법률 기초 | study/law | 10 | 456KB |
| study-biz | 사업·세금 기초 | study/biz | 10 | 372KB |
| study-voice | 음성 처리 | study/voice | 12 | 448KB |
| study-game | 게임 개발 기초 | study/game | 12 | 496KB |
| study-eipw | 정보처리기사 필기 | study/eipw | 10 | 412KB |
| study-eipp | 정보처리기사 실기 | study/eipp | 8 | 404KB |
| study-sqld | SQLD | study/sqld | 8 | 352KB |
| study-lnxm | 리눅스마스터 2급 | study/lnxm | 8 | 316KB |
| study-perf | 성능 최적화 | study/perf | 12 | 476KB |
| study-data | 데이터 분석 | study/data | 12 | 468KB |
| study-mobile | 모바일 앱 기초 | study/mobile | 12 | 472KB |
| study-compiler | 컴파일러·인터프리터 기초 | study/compiler | 10 | 400KB |
| study-cote | 코딩테스트 실전 | study/cote | 14 | 588KB |
| study-jsdeep | JavaScript 깊이 보기 | study/jsdeep | 10 | 420KB |
| study-ts | TypeScript 실전 | study/ts | 12 | 432KB |
| study-java | Java 실전 | study/java | 12 | 492KB |
| study-spring | Spring Boot 실무 | study/spring | 14 | 560KB |
| study-api | API 설계 실전 | study/api | 12 | 496KB |
| study-sqlp | SQL 실전과 튜닝 | study/sqlp | 12 | 548KB |
| study-test | 테스트 작성 실전 | study/test | 12 | 488KB |
| study-clean | 클린 코드와 리팩터링 | study/clean | 12 | 548KB |
| study-sysd | 시스템 설계 기초 | study/sysd | 14 | 532KB |
| study-regex | 정규식과 텍스트 처리 | study/regex | 8 | 288KB |
| study-e12 | 초등 1~2학년 수학 | study-math/e12 | 11 | 316KB |
| study-e34 | 초등 3~4학년 수학 | study-math/e34 | 13 | 424KB |
| study-e56 | 초등 5~6학년 수학 | study-math/e56 | 14 | 412KB |
| study-m1 | 중학교 1학년 수학 | study-math/m1 | 11 | 424KB |
| study-m2 | 중학교 2학년 수학 | study-math/m2 | 11 | 396KB |
| study-m3 | 중학교 3학년 수학 | study-math/m3 | 9 | 340KB |
| study-hc1 | 공통수학1 | study-math/hc1 | 11 | 372KB |
| study-hc2 | 공통수학2 | study-math/hc2 | 10 | 500KB |
| study-alg | 대수 | study-math/alg | 10 | 380KB |
| study-calc1 | 미적분Ⅰ | study-math/calc1 | 10 | 436KB |
| study-stat | 확률과 통계 | study-math/stat | 10 | 380KB |
| study-calc2 | 미적분Ⅱ | study-math/calc2 | 8 | 292KB |
| study-geo | 기하 | study-math/geo | 9 | 376KB |
| study-vocae | 초등 영단어 | study-en/vocae | 16 | 1.0MB |
| study-enge | 초등 영어 | study-en/enge | 10 | 304KB |
| study-vocam | 중학 영단어 | study-en/vocam | 24 | 1.8MB |
| study-engm | 중학 영어 | study-en/engm | 12 | 404KB |
| study-vocah | 고등 영단어 | study-en/vocah | 20 | 1.6MB |
| study-engh | 고등 영어 | study-en/engh | 12 | 556KB |
| study-vocap | 실용 영단어 | study-en/vocap | 20 | 1.7MB |
| study-engt | 실용 영어 | study-en/engt | 10 | 356KB |
| study-vocad | 개발 영단어 | study-en/vocad | 12 | 1.2MB |
| study-engd | 개발자 영어 | study-en/engd | 10 | 404KB |
| study-toeic | 토익 대비 | study-en/toeic | 10 | 428KB |
| study-jvn5 | 일본 단어 N5 | study-ja/jvn5 | 16 | 1.3MB |
| study-jagr | 일본어 입문 문법 | study-ja/jagr | 12 | 424KB |
| study-jvn4 | 일본 단어 N4 | study-ja/jvn4 | 14 | 1.3MB |
| study-jvn3 | 일본 단어 N3 | study-ja/jvn3 | 34 | 3.2MB |
| study-jvn2 | 일본 단어 N2 | study-ja/jvn2 | 36 | 3.5MB |
| study-jvn1 | 일본 단어 N1 | study-ja/jvn1 | 60 | 6.4MB |

## 옮긴 것(진행)

옮기며 바꾼 이름·합친 것만 적는다 — 옮겼는지는 `src/lib/tools.ts` 가 원본.

- sha256-generator → `hash`(다섯 방식을 한꺼번에 계산하게 바꿔 이름도)
- url-parser → `url-converter` 에 합침(넣은 글이 주소면 구성·쿼리를 같이 보여 줌)
- wordle → `word-guess`(단어 맞히기 — 이름이 남의 게임 이름이라)
- 메이플 보스 결정석 계산 → `maple-boss` 에 합침(보스 표와 결정석 수익을 한 화면에)
- 메이플 제네시스·데스티니 해방 → `maple-genesis`·`maple-destiny` 로 나눔

- screen-detector(old3 화면 감지 알림)는 옮기지 않음 — 같은 기능을 comma.rest 메이플 워치가 더 낫게 함(사용자 12-05)
- maple-watch(메이플 워치)는 comma.rest 에만 둔다 — 링크도 옮기기도 안 함(사용자 12-05 — 워커·모델을 두 곳에서 고치지 않게, MASTER 만 씀)
- 개발 참고 87개 → 도구 하나 `dev-reference`(개발 참고서, 주제 85개). korean-pg-comparison(PG 수수료 — 옛 값이라 틀림)은 뺐고, http-status 는 따로 있던 도구 그대로. 고친 것: OWASP 2021→2025판, Kafka ZooKeeper 제거(4.0), @MockBean→@MockitoBean, Spring Security 7 람다 문법, 네이버 로그인 CI 주장 삭제, 애플 로그인 정책(개인정보 보호형 로그인), 옛 프로젝트 이야기·도메인(comma.ddns.net) 삭제 등
- dev-cheatsheet(개발 참조표)는 '텍스트·문서' → '개발 참고' 묶음으로
- 학습 70과목 → 69과목(kana-study 는 자료가 없음). 921목차·79,211문제. 시험 → 연습(정답이 함께 내려감, 앞 목차 잠금 없음), 진도·오답은 이 브라우저
- 더한 도구(옛 저장소에 없던 것): gitignore-generator(.gitignore 만들기) · ppi-calculator(화면 PPI 계산기). 색 대비·팀 나누기·만 나이처럼 떠올린 것은 이미 다른 도구 안에 있어 더하지 않음
