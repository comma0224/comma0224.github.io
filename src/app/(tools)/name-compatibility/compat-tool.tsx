"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toJamo } from "@/lib/hangul";

// 자모 획수 — 이름 궁합에서 흔히 쓰는 기준(겹자모는 toJamo 가 나눠 줌: ㅘ → ㅗㅏ)
const STROKES: Record<string, number> = {
  ㄱ: 2, ㄲ: 4, ㄴ: 2, ㄷ: 3, ㄸ: 6, ㄹ: 5, ㅁ: 4, ㅂ: 4, ㅃ: 8, ㅅ: 2, ㅆ: 4, ㅇ: 1, ㅈ: 3, ㅉ: 6, ㅊ: 4, ㅋ: 3, ㅌ: 4, ㅍ: 4, ㅎ: 3,
  ㅏ: 2, ㅐ: 3, ㅑ: 3, ㅒ: 4, ㅓ: 2, ㅔ: 3, ㅕ: 3, ㅖ: 4, ㅗ: 2, ㅛ: 3, ㅜ: 2, ㅠ: 3, ㅡ: 1, ㅣ: 1,
};
const isName = (name: string) => /^[가-힣]{1,5}$/.test(name);
const strokesOf = (syllable: string) => toJamo(syllable).reduce((sum, j) => sum + (STROKES[j] ?? 0), 0);

/** 두 이름을 한 글자씩 번갈아 놓고, 이웃한 두 수를 더한 끝자리로 줄여 두 자리가 남을 때까지 */
function compatibility(a: string, b: string) {
  const letters: string[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) letters.push(...[a[i], b[i]].filter(Boolean));
  const rows = [letters.map(strokesOf)];
  while (rows.at(-1)!.length > 2) {
    const row = rows.at(-1)!;
    rows.push(row.slice(1).map((n, i) => (row[i] + n) % 10));
  }
  // 한 글자 이름끼리면 첫 줄(획수)이 바로 마지막이라 끝자리로
  const [x, y = 0] = rows.at(-1)!.map((n) => n % 10);
  return { letters, rows, score: x * 10 + y };
}
const comment = (s: number) => (s >= 90 ? "천생연분이에요!" : s >= 70 ? "아주 잘 맞아요" : s >= 50 ? "서로 맞춰 가면 좋아요" : s >= 30 ? "노력이 조금 필요해요" : "숫자는 숫자일 뿐이에요..");

export function CompatTool() {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const x = a.trim();
  const y = b.trim();
  const result = isName(x) && isName(y) ? compatibility(x, y) : null;

  return (
    <Columns>
      <Section title="이름" action={<Button size="sm" variant="ghost" disabled={!a && !b} onClick={() => (setA(b), setB(a))}>순서 바꾸기</Button>}>
        <div className="flex flex-wrap gap-group">
          <Labeled label="첫 번째 이름"><Input className="h-8 w-40" maxLength={5} value={a} placeholder="김콤마" onChange={(e) => setA(e.target.value)} /></Labeled>
          <Labeled label="두 번째 이름"><Input className="h-8 w-40" maxLength={5} value={b} placeholder="이쉼표" onChange={(e) => setB(e.target.value)} /></Labeled>
        </div>
        {x && y && !result && <p className="text-sm text-danger">완성된 한글 이름이 아니에요..</p>}
      </Section>
      <Section title="결과">
        {result && (
          <>
            <Headline label={`${x} ♥ ${y}`} value={`${result.score}%`} sub={comment(result.score)} />
            <div className="flex flex-col items-center gap-tight overflow-x-auto rounded-md border p-group font-mono text-sm tabular-nums">
              <div className="flex gap-inline font-semibold">{result.letters.map((ch, i) => <span key={i} className="w-6 text-center">{ch}</span>)}</div>
              {result.rows.map((row, r) => <div key={r} className="flex gap-inline">{row.map((n, i) => <span key={i} className="w-6 text-center">{n}</span>)}</div>)}
            </div>
          </>
        )}
      </Section>
    </Columns>
  );
}
