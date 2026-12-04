"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Section } from "@/components/section";
import { addDate, calendarDiff, daysBetween, formatDate, localToday, parseDate, toDateString } from "@/lib/day";
import { dec, num } from "@/lib/format";
import { won } from "@/lib/ko-number";
import { useNow } from "@/lib/local-value";

// 퇴직금 = 1일 평균임금 × 30 × 재직일수 / 365 (근로자퇴직급여 보장법 8조, 1년 이상)
export function SeveranceTool() {
  const now = useNow(60_000);
  const today = now === null ? "" : toDateString(localToday(now));
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [wages, setWages] = useState("");
  const [bonus, setBonus] = useState("");
  const [leave, setLeave] = useState("");

  const from = parseDate(start);
  const to = parseDate(end || today);
  const pay = toAmount(wages);
  const days = from !== null && to !== null ? daysBetween(from, to) : null;
  // 평균임금 기간 — 퇴직일 전날부터 거꾸로 3개월, 상여·연차수당은 1년 치의 3/12
  const periodStart = to === null ? null : addDate(to, -3, "month");
  const periodDays = to !== null && periodStart !== null ? daysBetween(periodStart, to) : 0;
  const total = (pay ?? 0) + ((toAmount(bonus) ?? 0) + (toAmount(leave) ?? 0)) * (3 / 12);
  const average = periodDays ? total / periodDays : 0;
  const severance = days ? (average * 30 * days) / 365 : 0;
  const tenure = from !== null && to !== null && days && days > 0 ? calendarDiff(from, to) : null;

  return (
    <Columns>
      <Section title="근무 정보">
        <DateField label="입사일" value={start} onChange={setStart} />
        <DateField label="퇴직일 (마지막 근무일 다음 날)" value={end || today} onChange={setEnd} />
        <Labeled label="퇴직 전 3개월 급여 합계 (세전, 기본급 + 수당)"><AmountInput className="max-w-48" unit="원" value={wages} onValue={setWages} /></Labeled>
        <Labeled label="1년 상여금"><AmountInput className="max-w-48" unit="원" value={bonus} onValue={setBonus} /></Labeled>
        <Labeled label="1년 연차수당"><AmountInput className="max-w-48" unit="원" value={leave} onValue={setLeave} /></Labeled>
      </Section>
      <Section title="결과">
        {days !== null && days <= 0 && <p className="text-sm text-danger">퇴직일이 입사일보다 빨라요..</p>}
        {days !== null && days > 0 && !!pay && (
          <>
            <Headline label="예상 퇴직금 (세전)" value={days >= 365 ? won(severance) : "대상 아님"} sub={days >= 365 ? undefined : "1년(365일) 이상 일해야 받을 수 있어요.."} />
            <InfoList items={[
              ["재직 기간", tenure ? `${tenure.years}년 ${tenure.months}개월 ${tenure.days}일` : "-"],
              ["재직일수", `${num(days)}일`],
              ["평균임금 기간", to !== null && periodStart !== null ? `${formatDate(periodStart)} ~ ${formatDate(addDate(to, -1, "day"))} (${periodDays}일)` : "-"],
              ["3개월 임금 총액", won(total)],
              ["1일 평균임금", `${dec(average, 2)}원`],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
