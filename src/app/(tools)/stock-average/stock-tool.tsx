"use client";

import { useRef, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { FieldGrid, Labeled } from "@/components/kit/labeled";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { dec } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Buy { id: number; price: string; qty: string }
const MAX_ROWS = 20;
const fmt = (n: number) => dec(n, 2); // 해외 주식처럼 소수 둘째 자리까지
const signed = (n: number) => `${n >= 0 ? "+" : ""}${fmt(n)}`;

export function StockTool() {
  const nextId = useRef(3);
  const [buys, setBuys] = useState<Buy[]>([{ id: 1, price: "", qty: "" }, { id: 2, price: "", qty: "" }]);
  const [current, setCurrent] = useState("");
  const [target, setTarget] = useState("");
  const update = (id: number, patch: Partial<Buy>) => setBuys(buys.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const valid = buys.flatMap((b) => {
    const price = toAmount(b.price);
    const qty = toAmount(b.qty);
    return price !== null && qty !== null && qty > 0 ? [{ price, qty }] : [];
  });
  const qty = valid.reduce((s, b) => s + b.qty, 0);
  const cost = valid.reduce((s, b) => s + b.price * b.qty, 0);
  const avg = qty ? cost / qty : null;
  const cur = toAmount(current);
  const goal = toAmount(target);
  const value = avg !== null && cur !== null ? cur * qty : null;

  // 목표 평단가 — 현재가로 x 주 더 사면 (cost + cur·x) / (qty + x) = goal
  let need: string | null = null;
  if (avg !== null && cur !== null && goal !== null && goal > 0) {
    if (Math.abs(goal - avg) < 1e-9) need = "이미 목표 평단가예요";
    else if ((goal - cur) * (avg - goal) <= 0) need = "현재가로는 만들 수 없어요..";
    else {
      const x = Math.ceil((cost - goal * qty) / (goal - cur));
      need = `${fmt(x)}주 (${fmt(x * cur)})`;
    }
  }

  return (
    <Columns>
      <Section title="매수">
        <div className="flex flex-col gap-inline">
          {buys.map((b, i) => (
            <div key={b.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-inline">
              <AmountInput aria-label={`${i + 1}번째 가격`} decimal value={b.price} onValue={(price) => update(b.id, { price })} placeholder={i === 0 ? "보유 평단가" : "추가 매수가"} />
              <AmountInput aria-label={`${i + 1}번째 수량`} decimal value={b.qty} onValue={(q) => update(b.id, { qty: q })} placeholder="0" unit="주" />
              <RemoveButton label="빼기" className={cn(buys.length <= 1 && "invisible")} onClick={() => setBuys(buys.filter((x) => x.id !== b.id))} />
            </div>
          ))}
        </div>
        <div><Button size="sm" variant="outline" disabled={buys.length >= MAX_ROWS} onClick={() => setBuys([...buys, { id: nextId.current++, price: "", qty: "" }])}>매수 추가</Button></div>
        <FieldGrid>
          <Labeled label="현재가 (선택)"><AmountInput decimal value={current} onValue={setCurrent} /></Labeled>
          <Labeled label="목표 평단가 (선택)"><AmountInput decimal value={target} onValue={setTarget} /></Labeled>
        </FieldGrid>
      </Section>
      <Section title="결과" action={avg !== null && <CopyButton text={String(Math.round(avg * 100) / 100)} />}>
        {avg !== null && (
          <>
            <Headline label="평균 단가" value={fmt(avg)} />
            <InfoList items={[
              ["총 수량", `${fmt(qty)}주`],
              ["총 매수 금액", fmt(cost)],
              ["평가 금액", value === null ? null : fmt(value)],
              ["평가 손익", value === null ? null : signed(value - cost)],
              ["수익률", value === null ? null : `${signed(((value - cost) / cost) * 100)}%`],
              ["목표까지 더 살 수량", need],
            ]} />
          </>
        )}
      </Section>
    </Columns>
  );
}
