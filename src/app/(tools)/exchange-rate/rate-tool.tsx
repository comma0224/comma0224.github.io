"use client";

import { ArrowLeftRight } from "lucide-react";
import { useEffect, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Headline } from "@/components/kit/headline";
import { Pick } from "@/components/kit/pick";
import { Section } from "@/components/section";
import { LoadError, Spinner } from "@/components/status";
import { Button } from "@/components/ui/button";
import { useLoad } from "@/lib/async";
import { dateTime } from "@/lib/format";
import { CURRENCIES, cross, fetchHistory, fetchLatest, formatMoney, HISTORY_CODES, nameOf, unitOf } from "./rates";

const HISTORY_DAYS = 90;
type Points = { date: string; value: number }[];

function Chart({ points }: { points: Points }) {
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const line = points.map((p, i) => `${((i / Math.max(1, points.length - 1)) * 300).toFixed(2)},${(95 - ((p.value - min) / span) * 90).toFixed(2)}`).join(" ");
  return (
    <div className="flex flex-col gap-tight">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="h-32 w-full rounded-md border" role="img" aria-label="지난 3개월 환율">
        <polyline points={line} fill="none" stroke="var(--color-primary)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
        <span>{points[0].date}</span>
        <span>최저 {formatMoney(min)} · 최고 {formatMoney(max)}</span>
        <span>{points[points.length - 1].date}</span>
      </div>
    </div>
  );
}

export function RateTool() {
  const { data: latest, error, reload } = useLoad(fetchLatest, []);
  const [amount, setAmount] = useState("100");
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("KRW");
  const [history, setHistory] = useState<{ key: string; points: Points } | null>(null);

  const key = `${from}-${to}`;
  const canHistory = from !== to && HISTORY_CODES.has(from) && HISTORY_CODES.has(to);
  useEffect(() => {
    if (!canHistory) return;
    fetchHistory(from, to, HISTORY_DAYS, new Date())
      .then((points) => setHistory({ key: `${from}-${to}`, points }))
      .catch(() => setHistory({ key: `${from}-${to}`, points: [] }));
  }, [from, to, canHistory]);

  if (!latest) return error ? <LoadError error={error} onRetry={reload} /> : <Spinner />;

  const codes = [...CURRENCIES.map((c) => c.code).filter((c) => c in latest.rates), ...Object.keys(latest.rates).filter((c) => !CURRENCIES.some((x) => x.code === c)).sort()];
  const options = codes.map((c) => ({ value: c, label: `${c} · ${nameOf(c)}` }));
  const value = toAmount(amount);
  const rate = cross(latest.rates, from, to);
  const resultText = value !== null ? `${formatMoney(value * rate)} ${to}` : "";
  const shown = canHistory && history?.key === key ? history.points : null;
  const pick = (code: string) => {
    setFrom(code);
    setTo("KRW");
    setAmount(String(unitOf(code)));
  };

  return (
    <Columns>
      <Section title="계산" action={<CopyButton text={resultText} />}>
        <AmountInput value={amount} onValue={setAmount} decimal aria-label="금액" unit={from} />
        <div className="flex items-center gap-inline">
          <Pick aria-label="바꿀 통화" className="min-w-0 flex-1" options={options} value={from} onChange={setFrom} />
          <Button size="icon-sm" variant="outline" title="통화 바꾸기" aria-label="통화 바꾸기" onClick={() => (setFrom(to), setTo(from))}><ArrowLeftRight /></Button>
          <Pick aria-label="받을 통화" className="min-w-0 flex-1" options={options} value={to} onChange={setTo} />
        </div>
        <Headline label={`${nameOf(from)} → ${nameOf(to)}`} value={resultText || "-"} sub={`1 ${from} = ${formatMoney(rate)} ${to} · ${dateTime(latest.updated)} 기준`} />
        {shown && shown.length > 1 && <Chart points={shown} />}
      </Section>
      <Section title="원화로 보기">
        <ul className="flex flex-col divide-y rounded-md border text-sm">
          {CURRENCIES.filter((c) => c.code !== "KRW" && c.code in latest.rates).map((c) => (
            <li key={c.code}>
              <button type="button" className="flex w-full items-center justify-between gap-inline px-group py-tight text-left hover:bg-muted" onClick={() => pick(c.code)}>
                <span>{c.name} ({c.code})</span>
                <span className="font-mono tabular-nums">{unitOf(c.code) > 1 && `${unitOf(c.code)} ${c.code} = `}{formatMoney(cross(latest.rates, c.code, "KRW") * unitOf(c.code))}</span>
              </button>
            </li>
          ))}
        </ul>
        <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:underline">Rates By Exchange Rate API</a>
      </Section>
    </Columns>
  );
}
