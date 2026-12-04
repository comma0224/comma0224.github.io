"use client";

import { useState } from "react";
import { TimeField } from "@/components/date-time";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { Textarea } from "@/components/ui/textarea";
import { pad2 } from "@/lib/format";
import { clock, DAY_MIN, hoursRows, korean, parseDuration, toMinutes } from "./time";

type Mode = "diff" | "sum" | "add";
const MODES = [{ value: "diff", label: "시각 차이" }, { value: "sum", label: "시간 합계" }, { value: "add", label: "시각 더하기" }] as const;
const SIGNS = [{ value: "+", label: "뒤 (+)" }, { value: "-", label: "앞 (−)" }] as const;

export function TimeTool() {
  const [mode, setMode] = useState<Mode>("diff");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("18:00");
  const [rest, setRest] = useState("60");
  const [lines, setLines] = useState("1:30\n2시간 15분\n45분");
  const [base, setBase] = useState("09:00");
  const [addH, setAddH] = useState("8");
  const [addM, setAddM] = useState("30");
  const [sign, setSign] = useState<"+" | "-">("+");

  let headline: { label: string; value: string } | null = null;
  let rows: [string, string | null][] = [];
  let error = "";
  let copy = "";

  if (mode === "diff") {
    const a = toMinutes(start);
    const b = toMinutes(end);
    if (a !== null && b !== null) {
      const span = b > a ? b - a : b - a + DAY_MIN;
      const work = (span - (toAmount(rest) ?? 0)) * 60;
      if (work < 0) error = "쉬는 시간이 전체 시간보다 길어요..";
      else {
        headline = { label: "일한 시간", value: korean(work) };
        rows = [["전체 시간", korean(span * 60)], ...hoursRows(work), ["끝 시각", b <= a ? "다음 날" : null]];
        copy = (work / 3600).toFixed(2);
      }
    }
  } else if (mode === "sum") {
    const items = lines.split("\n").filter((l) => l.trim());
    const bad = items.findIndex((l) => parseDuration(l) === null);
    if (bad >= 0) error = `${bad + 1}번째 줄 '${items[bad].trim()}' 을 읽지 못했어요..`;
    else if (items.length) {
      const total = items.reduce((s, l) => s + parseDuration(l)!, 0);
      headline = { label: `${items.length}개 합계`, value: korean(total) };
      rows = hoursRows(total);
      copy = clock(total);
    }
  } else {
    const t = toMinutes(base);
    const h = toAmount(addH) ?? 0;
    const m = toAmount(addM) ?? 0;
    if (t !== null) {
      const total = t + (sign === "-" ? -1 : 1) * (h * 60 + m);
      const days = Math.floor(total / DAY_MIN);
      const r = ((total % DAY_MIN) + DAY_MIN) % DAY_MIN;
      const hm = `${pad2(Math.floor(r / 60))}:${pad2(Math.floor(r % 60))}`;
      headline = { label: `${base} ${sign === "-" ? "−" : "+"} ${h}시간 ${m}분`, value: `${hm}${days ? ` (${days > 0 ? "+" : ""}${days}일)` : ""}` };
      rows = [["오전·오후", `${r < 720 ? "오전" : "오후"} ${Math.floor(r / 60) % 12 || 12}시 ${Math.floor(r % 60)}분`], ["날짜", days === 0 ? "같은 날" : days > 0 ? `${days}일 뒤` : `${-days}일 전`]];
      copy = hm;
    }
  }

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="계산" options={MODES} value={mode} onChange={setMode} />
        {mode === "diff" && (
          <div className="flex flex-wrap items-end gap-group">
            <TimeField label="시작 시각" value={start} onChange={setStart} />
            <TimeField label="끝 시각" value={end} onChange={setEnd} />
            <Labeled label="쉬는 시간"><AmountInput unit="분" className="w-24" value={rest} onValue={setRest} placeholder="0" /></Labeled>
          </div>
        )}
        {mode === "sum" && <Textarea aria-label="시간 목록" rows={8} spellCheck={false} className="font-mono" value={lines} placeholder={"1:30\n2시간 15분\n-0:20"} onChange={(e) => setLines(e.target.value)} />}
        {mode === "add" && (
          <>
            <div className="flex flex-wrap items-end gap-group">
              <TimeField label="기준 시각" value={base} onChange={setBase} />
              <Labeled label="시간"><AmountInput unit="시간" className="w-20" value={addH} onValue={setAddH} placeholder="0" /></Labeled>
              <Labeled label="분"><AmountInput unit="분" className="w-20" value={addM} onValue={setAddM} placeholder="0" /></Labeled>
            </div>
            <Segmented label="방향" options={SIGNS} value={sign} onChange={setSign} />
          </>
        )}
      </Section>
      <Section title="결과" action={<CopyButton text={copy} />}>
        {error && <p className="text-sm text-danger">{error}</p>}
        {!error && headline && (
          <>
            <Headline label={headline.label} value={headline.value} />
            <InfoList items={rows} />
          </>
        )}
      </Section>
    </Columns>
  );
}
