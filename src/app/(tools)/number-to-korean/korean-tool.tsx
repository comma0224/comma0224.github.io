"use client";

import { useState } from "react";
import { AmountInput } from "@/components/kit/amount-input";
import { CopyRows } from "@/components/kit/copy-rows";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { MAX_DIGITS, toContract, toHanja, toKorean, toMixed, withCommas } from "./korean";

export function KoreanTool() {
  const [value, setValue] = useState("");
  return (
    <div className="flex flex-col gap-group">
      <Section title="금액" action={<Button size="sm" variant="ghost" disabled={!value} onClick={() => setValue("")}>지우기</Button>}>
        <AmountInput aria-label="숫자" unit="원" className="max-w-72" value={value} onValue={(v) => setValue(v.slice(0, MAX_DIGITS))} placeholder="123456789" />
      </Section>
      {value && (
        <Section title="결과">
          <CopyRows rows={[
            ["한글", `${toKorean(value)}원`],
            ["띄어 쓰기", `${toKorean(value, true)} 원`],
            ["숫자 + 한글", `${toMixed(value)}원`],
            ["계약서", `${toContract(value)} (₩${withCommas(value)})`],
            ["한자(갖은자)", `金 ${toHanja(value)} 원整`],
          ]} />
        </Section>
      )}
    </div>
  );
}
