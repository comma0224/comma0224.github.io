// SQL 한 줄로 — 문자열·식별자 따옴표 안은 그대로 두고 주석을 지우고 공백을 하나로

export function minifySql(sql: string) {
  let out = "";
  let i = 0;
  let space = false;
  const push = (s: string) => {
    if (space && out && !/[\s(]$/.test(out) && !/^[),;]/.test(s)) out += " ";
    space = false;
    out += s;
  };
  const comment = (at: number) => (sql[at] === "-" && sql[at + 1] === "-") || (sql[at] === "/" && sql[at + 1] === "*");
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === "'" || ch === '"' || ch === "`") {
      // 따옴표 두 번('')은 이스케이프, 작은따옴표·백틱 안의 \ 도
      let j = i + 1;
      while (j < sql.length && !(sql[j] === ch && sql[j + 1] !== ch)) j += sql[j] === ch || (sql[j] === "\\" && ch !== '"') ? 2 : 1;
      push(sql.slice(i, j + 1));
      i = j + 1;
    } else if (ch === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      space = true;
    } else if (ch === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end < 0 ? sql.length : end + 2;
      space = true;
    } else if (/\s/.test(ch)) {
      space = true;
      i++;
    } else {
      // 낱말은 한 번에 — 따옴표·공백·주석이 나오기 전까지
      let j = i + 1;
      while (j < sql.length && /[^\s'"`]/.test(sql[j]) && !comment(j)) j++;
      push(sql.slice(i, j));
      i = j;
    }
  }
  return out.trim();
}
