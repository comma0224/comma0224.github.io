// 원고지 칸 세기 — 한 줄 20칸
// 규칙(일반적인 원고지 쓰기): 문단 첫 칸은 비움 · 줄 첫 칸에 오는 띄어쓰기는 쓰지 않음 · 줄바꿈하면 남은 칸은 비움
// · 영문 소문자·숫자는 두 글자를 한 칸에 · 줄 첫 칸에 오는 마침표·쉼표는 앞 줄 끝에 붙여 칸을 쓰지 않음
const COLUMNS = 20;
const PAIRED = /[a-z0-9]/;
const TRAILING_MARKS = /[.,!?)」』'"]/;

function manuscriptLines(text: string) {
  const paragraphs = text.replace(/\r\n/g, "\n").split("\n");
  let lines = 0;
  for (const paragraph of paragraphs) {
    const body = paragraph.trimEnd();
    if (!body.trim()) continue; // 빈 줄은 세지 않음
    let column = 1; // 들여쓰기 한 칸
    let paragraphLines = 1;
    const chars = [...body.trimStart()];
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (column === COLUMNS) {
        // 줄이 찼을 때: 띄어쓰기·문장부호는 다음 줄로 넘기지 않음
        if (c === " " || TRAILING_MARKS.test(c)) continue;
        column = 0;
        paragraphLines++;
      }
      if (PAIRED.test(c) && PAIRED.test(chars[i + 1] ?? "")) i++; // 두 글자 한 칸
      column++;
    }
    lines += paragraphLines;
  }
  return lines;
}

// 원고지 매수 — 200자(20×10)·400자(20×20)
export function manuscriptSheets(text: string) {
  const lines = manuscriptLines(text);
  return { lines, sheets200: Math.ceil(lines / 10), sheets400: Math.ceil(lines / 20) };
}
