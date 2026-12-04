"use client";

import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { Section } from "@/components/section";

// 청약 가점제 — 주택공급에 관한 규칙 별표 1(84점 만점, 2026-10 확인): 무주택기간 32 · 부양가족 35 · 통장 17(배우자 통장 최대 3점 포함)
const HOMELESS = [
  { label: "유주택자 또는 만 30세 미만 미혼", score: 0 },
  { label: "1년 미만", score: 2 },
  ...Array.from({ length: 14 }, (_, i) => ({ label: `${i + 1}년 이상 ~ ${i + 2}년 미만`, score: 4 + i * 2 })),
  { label: "15년 이상", score: 32 },
];
const FAMILY = Array.from({ length: 7 }, (_, n) => ({ label: n === 6 ? "6명 이상" : `${n}명`, score: 5 + n * 5 }));
const ACCOUNT = [
  { label: "6개월 미만", score: 1 },
  { label: "6개월 이상 ~ 1년 미만", score: 2 },
  ...Array.from({ length: 14 }, (_, i) => ({ label: `${i + 1}년 이상 ~ ${i + 2}년 미만`, score: 3 + i })),
  { label: "15년 이상", score: 17 },
];
// 배우자 통장(2024-03-25 시행): 배우자 가입기간의 50% 를 위 표로 매긴 점수 — 최대 3점, 본인과 합쳐 17점까지
const SPOUSE = [{ label: "없음", score: 0 }, { label: "1년 미만", score: 1 }, { label: "1년 이상 ~ 2년 미만", score: 2 }, { label: "2년 이상", score: 3 }];
const ACCOUNT_MAX = 17;
const options = (list: { label: string; score: number }[]) => list.map((x, i) => ({ value: String(i), label: `${x.label} · ${x.score}점` }));
const OPTS = { homeless: options(HOMELESS), family: options(FAMILY), account: options(ACCOUNT), spouse: options(SPOUSE) };

export function ScoreTool() {
  const [pick, setPick] = useState({ homeless: "5", family: "1", account: "6", spouse: "0" });
  const accountScore = Math.min(ACCOUNT_MAX, ACCOUNT[+pick.account].score + SPOUSE[+pick.spouse].score);
  const scores = [HOMELESS[+pick.homeless].score, FAMILY[+pick.family].score, accountScore];
  const field = (key: keyof typeof pick, label: string) => (
    <Labeled label={label}><Pick options={OPTS[key]} value={pick[key]} onChange={(v) => setPick({ ...pick, [key]: v })} /></Labeled>
  );

  return (
    <Columns>
      <Section title="입력">
        {field("homeless", "무주택 기간")}
        {field("family", "부양가족 수 (본인 빼고)")}
        {field("account", "청약통장 가입 기간")}
        {field("spouse", "배우자 청약통장 가입 기간")}
      </Section>
      <Section title="가점">
        <Headline label="청약 가점 (84점 만점)" value={`${scores[0] + scores[1] + scores[2]}점`} />
        <InfoList items={[
          ["무주택 기간", `${scores[0]} / 32점`],
          ["부양가족", `${scores[1]} / 35점`],
          ["청약통장", `${scores[2]} / 17점${SPOUSE[+pick.spouse].score ? ` (배우자 +${scores[2] - ACCOUNT[+pick.account].score})` : ""}`],
        ]} />
      </Section>
    </Columns>
  );
}
