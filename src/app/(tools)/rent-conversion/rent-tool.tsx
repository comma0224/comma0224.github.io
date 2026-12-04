"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { won } from "@/lib/ko-number";

type Mode = "toMonthly" | "toJeonse" | "rate";
const MODES = [{ value: "toMonthly", label: "전세 → 월세" }, { value: "toJeonse", label: "월세 → 전세" }, { value: "rate", label: "전환율" }] as const;
// 한국은행 기준금리(2026-10 확인 3.00%) — 바뀌면 고친다. 법정 전환율 상한 = 기준금리 + 2%p(주택임대차보호법 시행령 9조)
const BASE_RATE = 3.0;
const LEGAL_RATE = BASE_RATE + 2;

export function RentTool() {
  const [mode, setMode] = useState<Mode>("toMonthly");
  const [jeonse, setJeonse] = useState("");
  const [deposit, setDeposit] = useState("");
  const [monthly, setMonthly] = useState("");
  const [rate, setRate] = useState(String(LEGAL_RATE));

  const j = toAmount(jeonse);
  const d = toAmount(deposit) ?? 0;
  const m = toAmount(monthly);
  const r = toAmount(rate);

  let result: { label: string; value: string; copy: string; rows: [string, string][] } | null = null;
  let error = "";
  if (mode === "toMonthly" && j !== null && r) {
    if (d > j) error = "월세 보증금이 전세금보다 커요..";
    else {
      const rent = ((j - d) * r) / 100 / 12;
      result = { label: "월세", value: won(rent), copy: String(Math.round(rent)), rows: [["보증금", won(d)], ["바뀌는 금액", won(j - d)], ["전환율", `${r}%`]] };
    }
  } else if (mode === "toJeonse" && m !== null && r) {
    const total = d + (m * 12 * 100) / r;
    result = { label: "전세 환산 금액", value: won(total), copy: String(Math.round(total)), rows: [["보증금", won(d)], ["월세 → 보증금", won(total - d)], ["전환율", `${r}%`]] };
  } else if (mode === "rate" && j !== null && m !== null) {
    if (d >= j) error = "월세 보증금이 전세금보다 작지 않아요..";
    else {
      const v = ((m * 12) / (j - d)) * 100;
      result = { label: "전환율 (연)", value: `${v.toFixed(2)}%`, copy: v.toFixed(2), rows: [["법정 상한", `${LEGAL_RATE.toFixed(1)}%`], ["상한과 비교", v > LEGAL_RATE ? `${(v - LEGAL_RATE).toFixed(2)}%p 높아요` : "상한 안이에요"]] };
    }
  }

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="계산" options={MODES} value={mode} onChange={setMode} />
        {mode !== "toJeonse" && <Labeled label="전세금"><AmountInput className="max-w-48" unit="원" value={jeonse} onValue={setJeonse} /></Labeled>}
        <Labeled label="월세 보증금"><AmountInput className="max-w-48" unit="원" value={deposit} onValue={setDeposit} /></Labeled>
        {mode !== "toMonthly" && <Labeled label="월세"><AmountInput className="max-w-48" unit="원" value={monthly} onValue={setMonthly} /></Labeled>}
        {mode !== "rate" && <Labeled label={`전환율 (연) · 법정 상한 ${LEGAL_RATE.toFixed(1)}%`}><AmountInput className="max-w-24" unit="%" decimal value={rate} onValue={setRate} /></Labeled>}
      </Section>
      <Section title="결과" action={result && <CopyButton text={result.copy} />}>
        {error && <p className="text-sm text-danger">{error}</p>}
        {result && (
          <>
            <Headline label={result.label} value={result.value} />
            <InfoList items={result.rows} />
          </>
        )}
      </Section>
    </Columns>
  );
}
