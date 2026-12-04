"use client";

import { useState } from "react";
import { DateField } from "@/components/date-time";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { LOAD_FAILED, useLazy } from "@/lib/use-lazy";
import { Section } from "@/components/section";
import { Input } from "@/components/ui/input";
import { useNow } from "@/lib/local-value";
import type { Converted } from "@/lib/lunar";

type Mode = "toLunar" | "toSolar";
const MODES = [{ value: "toLunar", label: "양력 → 음력" }, { value: "toSolar", label: "음력 → 양력" }] as const;
const YEARS_AHEAD = 10;
const toInt = (v: string) => (/^\d+$/.test(v) ? Number(v) : NaN);

export function LunarTool() {
  const [mode, setMode] = useState<Mode>("toLunar");
  const [solar, setSolar] = useState("");
  const [lunar, setLunar] = useState({ year: "", month: "", day: "" });
  const [leap, setLeap] = useState(false);
  const now = useNow(60_000);
  const { lib, error: loadError } = useLazy(() => import("@/lib/lunar"), true);

  let result: Converted | null = null;
  let error = "";
  if (lib && mode === "toLunar") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(solar);
    if (m) {
      result = lib.fromSolar(Number(m[1]), Number(m[2]), Number(m[3]));
      if (!result) error = "바꿀 수 없는 날짜예요.. (1000-02-13 ~ 2050-12-31)";
    }
  } else if (lib && lunar.year && lunar.month && lunar.day) {
    result = lib.fromLunar({ year: toInt(lunar.year), month: toInt(lunar.month), day: toInt(lunar.day), leap });
    if (!result) error = leap ? "그해엔 그 달의 윤달이 없거나 없는 날짜예요.." : "없는 음력 날짜예요..";
  }

  const thisYear = now === null ? null : new Date(now).getFullYear();
  const upcoming = lib && result && thisYear !== null
    ? Array.from({ length: YEARS_AHEAD }, (_, i) => thisYear + i).map((year) => ({ year, value: lib.lunarInYear(year, result!.lunar.month, result!.lunar.day) }))
    : [];
  const headline = lib && result ? (mode === "toLunar" ? `음력 ${lib.lunarLabel(result.lunar)}` : `양력 ${lib.solarLabel(result.solar)}`) : "";
  const field = (key: keyof typeof lunar, label: string, w: string, ph: string) => (
    <Labeled label={label}><Input inputMode="numeric" className={`h-8 font-mono ${w}`} placeholder={ph} value={lunar[key]} onChange={(e) => setLunar({ ...lunar, [key]: e.target.value })} /></Labeled>
  );

  return (
    <div className="flex flex-col gap-group">
      <Columns>
        <Section title="날짜">
          <Segmented label="방향" options={MODES} value={mode} onChange={setMode} />
          {mode === "toLunar" ? (
            <DateField label="양력 날짜" min="1000-02-13" max="2050-12-31" value={solar} onChange={setSolar} />
          ) : (
            <>
              <div className="flex flex-wrap items-end gap-inline">
                {field("year", "음력 연", "w-24", "2026")}
                {field("month", "월", "w-16", "1")}
                {field("day", "일", "w-16", "1")}
              </div>
              <Check checked={leap} onChange={setLeap}>윤달</Check>
            </>
          )}
        </Section>
        <Section title="결과" action={<CopyButton text={headline} />}>
          {loadError && <p className="text-sm text-danger">{LOAD_FAILED}</p>}
          {error && <p className="text-sm text-danger">{error}</p>}
          {lib && result && (
            <>
              <Headline label={mode === "toLunar" ? "음력" : "양력"} value={mode === "toLunar" ? lib.lunarLabel(result.lunar) : lib.solarLabel(result.solar)} />
              <InfoList items={[["양력", lib.solarLabel(result.solar)], ["음력", lib.lunarLabel(result.lunar)], ["간지", `${result.gapja.year} ${result.gapja.month} ${result.gapja.day}`]]} />
            </>
          )}
        </Section>
      </Columns>
      {lib && result && upcoming.some((u) => u.value) && (
        <Section title={`음력 ${result.lunar.month}월 ${result.lunar.day}일 · 앞으로 ${YEARS_AHEAD}년`}>
          <table className="w-full text-sm">
            <tbody>
              {upcoming.filter((u) => u.value).map(({ year, value }) => (
                <tr key={year} className="border-b last:border-0">
                  <td className="py-tight font-mono tabular-nums">{year}</td>
                  <td className="py-tight tabular-nums">{lib.solarLabel(value!.solar)}{value!.shifted && <span className="text-muted-foreground"> · 30일 없음(29일)</span>}</td>
                  <td className="py-tight text-right text-muted-foreground">{value!.gapja.year}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
    </div>
  );
}
