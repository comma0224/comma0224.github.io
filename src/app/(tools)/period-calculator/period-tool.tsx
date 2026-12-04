"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { AmountInput } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { Labeled } from "@/components/kit/labeled";
import { SimpleTable } from "@/components/kit/simple-table";
import { Section } from "@/components/section";
import { addDate, daysBetween, dDayLabel, formatDate, localToday, parseDate } from "@/lib/day";
import { useNow } from "@/lib/local-value";

const CYCLES = 3;
const clamp = (value: string, min: number, max: number, fallback: number) => Math.min(max, Math.max(min, Math.floor(Number(value)) || fallback));
const short = (t: number) => formatDate(t).replace(/^\d+년 /, "");

/** 마지막 시작일 다음 주기부터, 생리 기간이 from 뒤에 끝나는 첫 시작일 */
function nextStart(start: number, cycleDays: number, from: number | null) {
  let t = addDate(start, cycleDays, "day");
  while (from !== null && t < from) t = addDate(t, cycleDays, "day");
  return t;
}

export function PeriodTool() {
  const now = useNow(60_000);
  const [last, setLast] = useState("");
  const [cycle, setCycle] = useState("28");
  const [length, setLength] = useState("5");

  const start = parseDate(last);
  const cycleDays = clamp(cycle, 20, 45, 28);
  const periodDays = clamp(length, 2, 10, 5);
  const today = now === null ? null : localToday(now);
  const first = start === null ? null : nextStart(start, cycleDays, today === null ? null : addDate(today, 1 - periodDays, "day"));
  // 배란일은 다음 생리 14일 전, 가임기는 그 5일 전 ~ 1일 뒤
  const cycles = first === null ? [] : Array.from({ length: CYCLES }, (_, i) => {
    const begin = addDate(first, i * cycleDays, "day");
    const ovulation = addDate(begin, -14, "day");
    return { begin, end: addDate(begin, periodDays - 1, "day"), ovulation, fertile: [addDate(ovulation, -5, "day"), addDate(ovulation, 1, "day")] };
  });
  const next = cycles[0];
  const left = next && today !== null ? daysBetween(today, next.begin) : null;

  return (
    <Columns>
      <Section title="입력">
        <DateField label="마지막 생리 시작일" value={last} onChange={setLast} />
        <div className="flex flex-wrap gap-inline">
          <Labeled label="생리 주기 (20~45)" className="w-32"><AmountInput unit="일" value={cycle} onValue={setCycle} /></Labeled>
          <Labeled label="생리 기간" className="w-28"><AmountInput unit="일" value={length} onValue={setLength} /></Labeled>
        </div>
      </Section>
      <Section title="결과">
        {next && (
          <>
            <Headline label="다음 생리 예정일" value={formatDate(next.begin)} sub={left === null ? undefined : left > 0 ? dDayLabel(left) : "생리 기간이에요"} />
            <SimpleTable head={["생리 예정", "배란 예정", "가임기"]} rows={cycles.map((c) => [`${short(c.begin)} ~ ${short(c.end)}`, short(c.ovulation), `${short(c.fertile[0])} ~ ${short(c.fertile[1])}`])} />
          </>
        )}
      </Section>
    </Columns>
  );
}
