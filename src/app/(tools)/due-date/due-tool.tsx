"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { AmountInput } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { SimpleTable } from "@/components/kit/simple-table";
import { Section } from "@/components/section";
import { addDate, daysBetween, dDayLabel, formatDate, localToday, parseDate } from "@/lib/day";
import { num } from "@/lib/format";
import { useNow } from "@/lib/local-value";

const PREGNANCY_DAYS = 280;
// 임신 주차별 시기(마지막 생리 시작일 기준 주수)
const MILESTONES: [number, string][] = [
  [4, "임신 반응 확인 가능"], [11, "1차 기형아 검사·목덜미 투명대 (11~13주)"], [14, "임신 중기 시작"],
  [16, "2차 기형아 검사 (15~20주)"], [20, "정밀 초음파 (20~24주)"], [24, "임신성 당뇨 검사 (24~28주)"],
  [28, "임신 후기 시작"], [37, "만삭 (37주부터)"], [40, "출산 예정일"],
];
const weekText = (days: number) => `${Math.floor(days / 7)}주 ${days % 7}일`;
const short = (t: number) => formatDate(t).replace(/^\d+년 /, "");

export function DueTool() {
  const now = useNow(60_000);
  const [lmp, setLmp] = useState("");
  const [cycle, setCycle] = useState("28");

  const start = parseDate(lmp);
  const cycleDays = Math.min(45, Math.max(20, Math.floor(Number(cycle)) || 28));
  // 주기가 28일과 다르면 그만큼 예정일이 밀린다(네겔레 법칙 보정)
  const due = start === null ? null : addDate(start, PREGNANCY_DAYS + cycleDays - 28, "day");
  const today = now === null ? null : localToday(now);
  const base = due === null ? null : addDate(due, -PREGNANCY_DAYS, "day");
  const elapsed = base !== null && today !== null ? daysBetween(base, today) : null;
  const left = due !== null && today !== null ? daysBetween(today, due) : null;

  return (
    <Columns>
      <Section title="입력">
        <DateField label="마지막 생리 시작일" value={lmp} onChange={setLmp} />
        <Labeled label="생리 주기 (20~45일)" className="w-32"><AmountInput unit="일" value={cycle} onValue={setCycle} /></Labeled>
      </Section>
      <Section title="결과">
        {due !== null && base !== null && (
          <>
            <Headline label="출산 예정일" value={formatDate(due)} sub={left === null ? undefined : left >= 0 ? dDayLabel(left) : `예정일에서 ${num(-left)}일 지났어요`} />
            <InfoList items={[
              ["지금 임신 주수", elapsed === null || elapsed > 300 ? null : elapsed < 0 ? "시작 전" : weekText(elapsed)],
              ["예상 수정일 (2주 0일)", formatDate(addDate(base, 14, "day"))],
              ["만삭 시작 (37주 0일)", formatDate(addDate(base, 37 * 7, "day"))],
            ]} />
            <SimpleTable
              head={["주수", "날짜", "내용"]}
              rows={MILESTONES.map(([week, text]) => [`${week}주`, short(addDate(base, week * 7, "day")), text])}
              tone={(i) => (today !== null && addDate(base, MILESTONES[i][0] * 7, "day") <= today ? "muted" : undefined)}
            />
          </>
        )}
      </Section>
    </Columns>
  );
}
