"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Section } from "@/components/section";
import { addDate, calendarDiff, formatDate, localToday, parseDate } from "@/lib/day";
import { useNow } from "@/lib/local-value";
import { cn } from "@/lib/utils";

// 근속 n년을 채운 날에 생기는 연차 — 15일, 3년차부터 2년마다 1일 더(최대 25일, 근로기준법 60조)
const leaveOfYear = (years: number) => Math.min(25, 15 + Math.floor((years - 1) / 2));
const YEARS = [0, ...Array.from({ length: 21 }, (_, i) => i + 1)];

export function LeaveTool() {
  const now = useNow(60_000);
  const [hired, setHired] = useState("");
  const [base, setBase] = useState("");
  const start = parseDate(hired);
  const end = parseDate(base) ?? (now === null ? null : localToday(now));
  const diff = start !== null && end !== null && end >= start ? calendarDiff(start, end) : null;

  // 1년 미만: 지난 달 수(최대 11), 1년 이상: 이번 근속 연도 연차
  const monthsTotal = diff ? diff.years * 12 + diff.months : 0;
  const firstYear = !!diff && diff.years < 1;
  const current = !diff ? 0 : firstYear ? Math.min(11, monthsTotal) : leaveOfYear(diff.years);
  const nextAt = start === null || !diff ? null : addDate(start, firstYear && monthsTotal < 11 ? monthsTotal + 1 : (diff.years + 1) * 12, "month");
  const nextDays = !diff ? 0 : firstYear && monthsTotal < 11 ? 1 : leaveOfYear(diff.years + 1);

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="입력">
          <DateField label="입사일" value={hired} onChange={setHired} />
          <DateField label="기준일 (비우면 오늘)" value={base} onChange={setBase} />
        </Section>
        <Section title="결과">
          {start !== null && end !== null && end < start && <p className="text-sm text-danger">기준일이 입사일보다 빨라요..</p>}
          {diff && (
            <>
              <Headline label={firstYear ? "지금까지 생긴 연차 (1년 미만, 매달 1일)" : `이번 근속 연도 연차 (${diff.years + 1}년차)`} value={`${current}일`} />
              <InfoList items={[["근속 기간", `${diff.years}년 ${diff.months}개월 ${diff.days}일`], ["다음에 생기는 날", nextAt === null ? "-" : formatDate(nextAt)], ["그날 생기는 연차", `${nextDays}일`]]} />
            </>
          )}
        </Section>
      </Columns>
      <Section title="근속 연수별 연차">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-muted-foreground"><th className="py-tight font-normal">근속</th><th className="py-tight font-normal">생기는 날</th><th className="py-tight font-normal">연차</th></tr>
          </thead>
          <tbody>
            {YEARS.map((y) => (
              <tr key={y} className={cn("border-b text-center last:border-0", y > 0 && diff?.years === y && "bg-primary-soft font-semibold text-primary-text")}>
                <td className="py-tight">{y ? `${y}년` : "1년 미만"}</td>
                <td className="py-tight">{!y ? "매달" : start !== null ? formatDate(addDate(start, y * 12, "month")).replace(/ \(.\)$/, "") : "-"}</td>
                <td className="py-tight font-mono tabular-nums">{y ? `${leaveOfYear(y)}일` : "월 1일 (최대 11일)"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </div>
  );
}
