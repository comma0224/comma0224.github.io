"use client";

import { useRef, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { Segmented } from "@/components/kit/segmented";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { won } from "@/lib/ko-number";
import { settle } from "./settle";

interface Row { id: number; name: string; paid: string }
const UNITS = ["1", "10", "100", "1000"].map((u) => ({ value: u, label: `${u}원` }));
const MAX_PEOPLE = 30;

export function DutchTool() {
  const nextId = useRef(4);
  const [rows, setRows] = useState<Row[]>([1, 2, 3].map((id) => ({ id, name: "", paid: "" })));
  const [unit, setUnit] = useState("100");

  const people = rows.map((r, i) => ({ name: r.name.trim() || `${i + 1}번`, paid: toAmount(r.paid) ?? 0 }));
  const result = settle(people, Number(unit));
  const ready = result.total > 0;
  const update = (id: number, patch: Partial<Row>) => setRows((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const text = ready ? [`총 ${won(result.total)} · ${people.length}명 · 1인당 ${won(result.share)}`, ...result.transfers.map((t) => `${t.from} → ${t.to} ${won(t.amount)}`)].join("\n") : "";

  return (
    <Columns>
      <Section title={`사람 ${rows.length}명`} action={<Button size="sm" variant="ghost" disabled={rows.every((r) => !r.name && !r.paid)} onClick={() => setRows((list) => list.map((r) => ({ ...r, name: "", paid: "" })))}>지우기</Button>}>
        <ol className="flex flex-col gap-inline">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-center gap-inline">
              <Input aria-label={`이름 ${i + 1}`} placeholder={`${i + 1}번`} className="h-8 max-w-32" value={r.name} onChange={(e) => update(r.id, { name: e.target.value })} />
              <AmountInput aria-label={`낸 돈 ${i + 1}`} placeholder="0" className="max-w-40" unit="원" value={r.paid} onValue={(paid) => update(r.id, { paid })} />
              <RemoveButton label="빼기" className="ml-auto" disabled={rows.length <= 2} onClick={() => setRows((list) => list.filter((x) => x.id !== r.id))} />
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-inline">
          <Button size="sm" variant="outline" disabled={rows.length >= MAX_PEOPLE} onClick={() => setRows((list) => [...list, { id: nextId.current++, name: "", paid: "" }])}>사람 추가</Button>
          <span className="ml-auto text-sm text-muted-foreground">올림</span>
          <Segmented label="올림 단위" options={UNITS} value={unit} onChange={setUnit} />
        </div>
      </Section>
      <Section title="정산" action={<CopyButton text={text} />}>
        {ready && (
          <>
            <Headline label="1인당" value={won(result.share)} sub={`총 ${won(result.total)} ÷ ${people.length}명${result.surplus ? ` · 올림으로 ${won(result.surplus)} 남아요` : ""}`} />
            {result.transfers.length ? (
              <ul className="flex flex-col divide-y rounded-md border text-sm">
                {result.transfers.map((t, i) => (
                  <li key={i} className="flex items-center gap-inline px-group py-inline">
                    <span>{t.from}</span><span className="text-muted-foreground">→</span><span>{t.to}</span>
                    <span className="ml-auto font-mono font-semibold tabular-nums">{won(t.amount)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">보낼 돈이 없어요..</p>}
          </>
        )}
      </Section>
    </Columns>
  );
}
