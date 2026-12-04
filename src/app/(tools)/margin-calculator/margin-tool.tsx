"use client";

import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { dec } from "@/lib/format";
import { won } from "@/lib/ko-number";
import { fromPrice, fromTarget } from "./margin";

type Mode = "price" | "target";
const MODES = [{ value: "price", label: "판매가로" }, { value: "target", label: "목표 마진율로" }] as const;
const pct = (n: number) => `${dec(n, 2)}%`;

export function MarginTool() {
  const [mode, setMode] = useState<Mode>("price");
  const [cost, setCost] = useState("");
  const [price, setPrice] = useState("");
  const [target, setTarget] = useState("30");
  const [extra, setExtra] = useState("");
  const [feeRate, setFeeRate] = useState("");

  const c = toAmount(cost);
  const e = toAmount(extra) ?? 0;
  const f = toAmount(feeRate) ?? 0;
  const p = toAmount(price);
  const t = toAmount(target);
  const result = c === null ? null : mode === "price" ? (p ? fromPrice(p, c, e, f) : null) : t === null ? null : fromTarget(t, c, e, f);
  const impossible = mode === "target" && c !== null && t !== null && !result;

  return (
    <Columns>
      <Section title="입력">
        <Segmented label="계산" options={MODES} value={mode} onChange={setMode} />
        <FieldGrid>
          <Labeled label="원가"><AmountInput unit="원" value={cost} onValue={setCost} /></Labeled>
          {mode === "price"
            ? <Labeled label="판매가"><AmountInput unit="원" value={price} onValue={setPrice} /></Labeled>
            : <Labeled label="목표 마진율"><AmountInput unit="%" decimal value={target} onValue={setTarget} /></Labeled>}
          <Labeled label="판매 수수료율 (선택)"><AmountInput unit="%" decimal value={feeRate} onValue={setFeeRate} /></Labeled>
          <Labeled label="기타 비용 (선택)"><AmountInput unit="원" value={extra} onValue={setExtra} /></Labeled>
        </FieldGrid>
      </Section>
      <Section title="결과" action={result && <CopyButton text={String(mode === "price" ? Math.round(result.profit) : result.price)} />}>
        {impossible && <p className="text-sm text-danger">수수료율 + 목표 마진율이 100% 를 넘어요..</p>}
        {result && (
          <>
            {mode === "price"
              ? <Headline label="마진율" value={pct(result.margin)} sub={`한 개 팔면 ${won(Math.abs(result.profit))} ${result.profit < 0 ? "손해예요" : "남아요"}`} />
              : <Headline label="판매가" value={won(result.price)} sub={`마진율 ${pct(result.margin)} · 한 개에 ${won(result.profit)}`} />}
            <InfoList items={[
              ["판매가", won(result.price)],
              ["원가", won(c ?? 0)],
              ["수수료", won(result.fee)],
              ["기타 비용", won(e)],
              ["이익", won(result.profit)],
              ["마진율", pct(result.margin)],
              ["원가 대비 이익률", pct(result.markup)],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
