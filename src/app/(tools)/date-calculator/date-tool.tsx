"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { Check } from "@/components/form";
import { AmountInput } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { addDate, ageOf, calendarDiff, daysBetween, dDayLabel, formatDate, localToday, nextBirthday, parseDate, toDateString, type Unit, weekInfo } from "@/lib/day";
import { num } from "@/lib/format";
import { useNow } from "@/lib/local-value";

type Mode = "between" | "add" | "age" | "week";
const MODES = [{ value: "between", label: "날짜 간격" }, { value: "add", label: "날짜 더하기" }, { value: "age", label: "만 나이" }, { value: "week", label: "몇 주차" }] as const;
const UNITS = [{ value: "day", label: "일" }, { value: "week", label: "주" }, { value: "month", label: "개월" }, { value: "year", label: "년" }] as const;
const SIGNS = [{ value: "+", label: "뒤" }, { value: "-", label: "전" }] as const;
const ANNIVERSARIES = [100, 200, 300, 500, 1000, 2000];

export function DateTool() {
  const now = useNow(60_000);
  const todayTime = now === null ? null : localToday(now);
  const today = todayTime === null ? "" : toDateString(todayTime);

  const [mode, setMode] = useState<Mode>("between");
  const [includeFirst, setIncludeFirst] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [base, setBase] = useState("");
  const [amount, setAmount] = useState("100");
  const [unit, setUnit] = useState<Unit>("day");
  const [sign, setSign] = useState<"+" | "-">("+");
  const [birth, setBirth] = useState("");
  const [ageBase, setAgeBase] = useState("");
  const [weekDay, setWeekDay] = useState("");

  // 비워 둔 기준 날짜는 오늘
  const startTime = parseDate(start || today);
  const endTime = parseDate(end);
  const baseTime = parseDate(base || today);
  const birthTime = parseDate(birth);
  const ageBaseTime = parseDate(ageBase || today);
  const weekTime = parseDate(weekDay || today);
  const first = includeFirst ? 1 : 0;

  let result: React.ReactNode = null;
  if (mode === "between" && startTime !== null && endTime !== null) {
    const days = daysBetween(startTime, endTime);
    const diff = days >= 0 ? calendarDiff(startTime, endTime) : calendarDiff(endTime, startTime);
    result = (
      <>
        <Headline label="시작일 기준 종료일" value={dDayLabel(days)} />
        <InfoList items={[
          ["일수", `${num(Math.abs(days) + first)}일`],
          ["주", `${num(Math.floor(Math.abs(days) / 7))}주 ${Math.abs(days) % 7}일`],
          ["달력 기준", `${diff.years}년 ${diff.months}개월 ${diff.days}일`],
          ["시작일", formatDate(startTime)],
          ["종료일", formatDate(endTime)],
        ]} />
      </>
    );
  }
  if (mode === "add" && baseTime !== null && amount) {
    const target = addDate(baseTime, Number(amount) * (sign === "-" ? -1 : 1), unit);
    result = Number.isNaN(new Date(target).getTime()) ? (
      <p className="text-sm text-danger">계산할 수 있는 날짜 범위를 넘었어요..</p>
    ) : (
      <>
        <Headline label={`${amount}${UNITS.find((u) => u.value === unit)!.label} ${sign === "-" ? "전" : "뒤"}`} value={formatDate(target)} />
        <InfoList items={ANNIVERSARIES.map((n) => {
          const day = addDate(baseTime, n - first, "day");
          return [`${num(n)}일`, todayTime === null ? formatDate(day) : `${formatDate(day)} · ${dDayLabel(daysBetween(todayTime, day))}`] as const;
        })} />
      </>
    );
  }
  if (mode === "age" && birthTime !== null && ageBaseTime !== null) {
    if (birthTime > ageBaseTime) result = <p className="text-sm text-danger">생년월일이 기준일보다 뒤예요..</p>;
    else {
      const age = ageOf(birthTime, ageBaseTime);
      const next = nextBirthday(birthTime, ageBaseTime);
      result = (
        <>
          <Headline label="만 나이" value={`${age.full}세`} />
          <InfoList items={[
            ["연 나이", `${age.year}세`],
            ["세는 나이", `${age.counting}세`],
            ["태어난 지", `${num(daysBetween(birthTime, ageBaseTime) + 1)}일째`],
            ["다음 생일", `${formatDate(next)} · ${dDayLabel(daysBetween(ageBaseTime, next))}`],
          ]} />
        </>
      );
    }
  }
  if (mode === "week" && weekTime !== null) {
    const w = weekInfo(weekTime);
    result = (
      <>
        <Headline label="ISO 주차 (월요일 시작)" value={`${w.year}년 ${w.week}주차`} sub={`${w.month}월 ${w.monthWeek}주차`} />
        <InfoList items={[
          ["그 주", `${formatDate(w.monday)} ~ ${formatDate(w.sunday)}`],
          ["올해 며칠째", `${w.dayOfYear}일째 / ${w.daysInYear}일`],
        ]} />
      </>
    );
  }

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="계산" options={MODES} value={mode} onChange={setMode} />
        {mode === "between" && (
          <>
            <DateField label="시작일" value={start || today} onChange={setStart} />
            <DateField label="종료일" value={end} onChange={setEnd} />
          </>
        )}
        {mode === "add" && (
          <>
            <DateField label="기준일" value={base || today} onChange={setBase} />
            <Labeled label="기간">
              <div className="flex flex-wrap items-center gap-inline">
                <AmountInput aria-label="기간" className="w-24" value={amount} onValue={(v) => setAmount(v.slice(0, 6))} />
                <Segmented label="단위" options={UNITS} value={unit} onChange={setUnit} />
                <Segmented label="방향" options={SIGNS} value={sign} onChange={setSign} />
              </div>
            </Labeled>
          </>
        )}
        {mode === "age" && (
          <>
            <DateField label="생년월일" value={birth} onChange={setBirth} />
            <DateField label="기준일" value={ageBase || today} onChange={setAgeBase} />
          </>
        )}
        {mode === "week" && <DateField label="날짜" value={weekDay || today} onChange={setWeekDay} />}
        {(mode === "between" || mode === "add") && <Check checked={includeFirst} onChange={setIncludeFirst}>첫날 포함 (시작일을 1일째로)</Check>}
      </Section>
      <Section title="결과">{result}</Section>
    </Columns>
  );
}
