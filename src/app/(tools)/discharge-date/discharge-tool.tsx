"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Segmented } from "@/components/kit/segmented";
import { ProgressBar } from "@/components/progress";
import { Section } from "@/components/section";
import { addDate, daysBetween, dDayLabel, formatDate, localToday, parseDate } from "@/lib/day";
import { num } from "@/lib/format";
import { useNow } from "@/lib/local-value";

// 복무기간(2026년 기준, 병역법 시행령)
const BRANCHES = [
  { value: "army", label: "육군", months: 18 },
  { value: "marine", label: "해병대", months: 18 },
  { value: "navy", label: "해군", months: 20 },
  { value: "airforce", label: "공군", months: 21 },
  { value: "reserve", label: "상근예비역", months: 18 },
  { value: "social", label: "사회복무요원", months: 21 },
] as const;
type Branch = (typeof BRANCHES)[number]["value"];

// 'YYYY-MM-DD' 를 UTC 자정으로 센 값 → 이 브라우저 시간대의 그날 0시
const local = (utc: number) => {
  const d = new Date(utc);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime();
};

export function DischargeTool() {
  const now = useNow(1000);
  const [branch, setBranch] = useState<Branch>("army");
  const [start, setStart] = useState("");
  const months = BRANCHES.find((b) => b.value === branch)!.months;
  const from = parseDate(start);
  const end = from === null ? null : addDate(addDate(from, months, "month"), -1, "day");
  const today = now === null ? null : localToday(now);

  const progress = from !== null && end !== null && now !== null ? Math.min(100, Math.max(0, ((now - local(from)) / (local(end) - local(from))) * 100)) : 0;
  const total = from !== null && end !== null ? daysBetween(from, end) + 1 : 0;
  const served = from !== null && today !== null ? Math.min(total, Math.max(0, daysBetween(from, today) + 1)) : 0;
  const left = end !== null && today !== null ? daysBetween(today, end) : 0;

  return (
    <Columns>
      <Section title="입대">
        <Segmented label="복무" options={BRANCHES} value={branch} onChange={setBranch} />
        <DateField label={`입대일 · ${months}개월`} value={start} onChange={setStart} />
      </Section>
      <Section title="결과">
        {from !== null && end !== null && (
          <>
            <Headline label="전역일" value={formatDate(end)} sub={today === null ? undefined : left > 0 ? dDayLabel(left) : left === 0 ? "오늘 전역해요" : `전역한 지 ${num(-left)}일`} />
            <div className="flex flex-col gap-tight">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">진행률</span>
                <span className="font-mono font-semibold tabular-nums">{progress.toFixed(5)}%</span>
              </div>
              <ProgressBar value={progress / 100} label="복무 진행률" />
            </div>
            <InfoList
              items={[
                ["입대일", formatDate(from)],
                ["전체 복무일", `${num(total)}일`],
                ["복무한 날", today !== null && today >= from ? `${num(served)}일째` : "입대 전"],
                ["남은 날", `${num(Math.max(0, left))}일`],
                ["남은 시간", now !== null ? `${num(Math.max(0, Math.floor((local(end) - now) / 3_600_000)))}시간` : "-"],
              ]}
            />
          </>
        )}
      </Section>
    </Columns>
  );
}
