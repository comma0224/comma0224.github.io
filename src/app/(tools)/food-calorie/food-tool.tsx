"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Segmented } from "@/components/kit/segmented";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { num } from "@/lib/format";
import { CATEGORIES, FOODS } from "./foods";

type Food = (typeof FOODS)[number];
const KINDS = [{ value: "all", label: "전체" }, ...Object.entries(CATEGORIES).map(([value, label]) => ({ value, label }))];
// 운동 환산 — kcal = MET × 3.5 × 몸무게 ÷ 200 × 분
const EXERCISES: [string, number][] = [["걷기 (보통 속도)", 3.5], ["자전거 (보통)", 6.8], ["달리기 (8km/h)", 8.3], ["줄넘기", 11.8]];

export function FoodTool() {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("all");
  const [eaten, setEaten] = useState<{ food: Food; count: number }[]>([]);
  const [weight, setWeight] = useState("65");

  const q = query.trim();
  const list = FOODS.filter((f) => (kind === "all" || f[0] === kind) && (!q || f[1].includes(q)));
  const total = eaten.reduce((s, e) => s + e.food[3] * e.count, 0);
  const kg = toAmount(weight) ?? 0;
  const change = (food: Food, by: number) => setEaten((all) => {
    const has = all.some((e) => e.food === food);
    return (has ? all.map((e) => (e.food === food ? { ...e, count: e.count + by } : e)) : [...all, { food, count: by }]).filter((e) => e.count > 0);
  });

  return (
    <Columns>
      <Section title="음식 찾기">
        <Input aria-label="음식 찾기" className="h-8" placeholder="김밥" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Segmented label="분류" options={KINDS} value={kind} onChange={setKind} />
        {list.length ? (
          <ul className="flex max-h-96 flex-col divide-y overflow-y-auto rounded-md border text-sm">
            {list.map((f) => (
              <li key={`${f[1]}-${f[2]}`} className="flex items-center gap-inline px-inline py-tight">
                <span className="min-w-0 flex-1">{f[1]} <span className="text-xs text-muted-foreground">{f[2]}</span></span>
                <span className="font-mono tabular-nums">{f[3]}</span>
                <Button size="icon-sm" variant="ghost" aria-label={`${f[1]} 담기`} onClick={() => change(f, 1)}><Plus /></Button>
              </li>
            ))}
          </ul>
        ) : <EmptyState found />}
      </Section>
      <Section title="먹은 음식" action={<Button size="sm" variant="ghost" disabled={!eaten.length} onClick={() => setEaten([])}>비우기</Button>}>
        <Headline label="합계" value={`${num(total)} kcal`} />
        {eaten.length > 0 && (
          <ul className="flex flex-col divide-y rounded-md border text-sm">
            {eaten.map(({ food, count }) => (
              <li key={`${food[1]}-${food[2]}`} className="flex items-center gap-tight px-inline py-tight">
                <span className="min-w-0 flex-1">{food[1]} <span className="text-xs text-muted-foreground">{food[2]}</span></span>
                <Button size="icon-sm" variant="ghost" aria-label="하나 빼기" onClick={() => change(food, -1)}><Minus /></Button>
                <span className="w-6 text-center font-mono tabular-nums">{count}</span>
                <Button size="icon-sm" variant="ghost" aria-label="하나 더" onClick={() => change(food, 1)}><Plus /></Button>
                <span className="w-16 text-right font-mono tabular-nums">{num(food[3] * count)}</span>
              </li>
            ))}
          </ul>
        )}
        <Labeled label="이만큼 태우려면 · 몸무게" className="w-40"><AmountInput value={weight} onValue={setWeight} decimal unit="kg" /></Labeled>
        <InfoList items={EXERCISES.map(([name, met]) => [name, kg > 0 && total > 0 ? `${Math.ceil(total / ((met * 3.5 * kg) / 200))}분` : "-"] as const)} />
      </Section>
    </Columns>
  );
}
