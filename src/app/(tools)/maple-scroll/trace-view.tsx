"use client";

import { type ReactNode, useMemo, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { QuantileCurve } from "@/components/kit/quantile-curve";
import { Chip, ChipRow } from "@/components/maple/chip";
import { GearPicker } from "@/components/maple/gear-picker";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { num } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import { isObject, localValue } from "@/lib/local-value";
import { type GearPart } from "@/lib/maple/gear";
import { cn } from "@/lib/utils";
import { ACTION_NAMES, type ActionKind, type Gear, INNOCENT_TRACES, type Rate, type ScrollInput, solveScroll, successRate, TRACES, WHITE_TRACES } from "./scroll";

const RATES: Rate[] = [100, 70, 30, 15];
const LEVELS = [140, 150, 160, 200, 250];
// 보조무기·엠블렘은 주흔작 표가 없어 뺀다
const NO_SCROLL: GearPart[] = ["보조무기", "엠블렘"];
/** 부위 → 주흔 표 종류 */
const gearOf = (p: GearPart): Gear =>
  p === "무기" ? "weapon" : p === "장갑" ? "glove" : p === "기계심장" ? "heart" : ["모자", "상의", "하의", "한벌옷", "신발", "망토"].includes(p) ? "armor" : "accessory";

interface Prices {
  trace: string;
  white10: string;
  white5: string;
  innocent50: string;
}
const NO_PRICES: Prices = { trace: "", white10: "", white5: "", innocent50: "" };
const priceStore = localValue<Prices>("maple-scroll:prices", NO_PRICES, (v) => (isObject(v) && typeof v.trace === "string" ? { ...NO_PRICES, ...(v as Partial<Prices>) } : undefined));

const ACTION_CLASS: Record<ActionKind, string> = {
  scroll: "",
  white100: "text-primary-text",
  white10: "text-primary-text",
  white5: "text-primary-text",
  innocent: "text-danger-text font-semibold",
  innocent50: "text-danger-text font-semibold",
};

/** 주흔작 — 상태(성공 k·남은 업횟 r)마다 작·순백·이노센트를 정책 반복으로 골라 완성 기대 비용 */
export function TraceView({ modes }: { modes: ReactNode }) {
  const [part, setPart] = useState<GearPart>("모자");
  const [item, setItem] = useState<number | null>(null);
  const gear = gearOf(part);
  const [level, setLevel] = useState(200);
  const [rate, setRate] = useState<Rate>(15);
  const [slots, setSlots] = useState("8");
  const [goal, setGoal] = useState("8");
  const [done, setDone] = useState("0");
  const [left, setLeft] = useState("");
  const [dexterity, setDexterity] = useState("100");
  const [guild, setGuild] = useState(true);
  const [fearless, setFearless] = useState(false);
  const [fever, setFever] = useState(true);
  const [traceHalf, setTraceHalf] = useState(false);
  const [innocent, setInnocent] = useState<"innocent" | "ark">("innocent");
  const prices = priceStore.use();

  // 그 장비에 없는 레벨은 뺀다(무기·장신구 250제, 기계심장은 200제만)
  const levels = LEVELS.filter((l) => TRACES[gear][l]);
  // 주흔 표는 레벨대 — 그 레벨 이하에서 가장 높은 칸(장신구 250제 → 200제 칸)
  const keys = Object.keys(TRACES[gear]).map(Number);
  const lv = keys.filter((l) => l <= level).pop() ?? keys[0];
  const rates = RATES.filter((r) => TRACES[gear][lv]?.[r]);
  const rt = rates.includes(rate) ? rate : rates[rates.length - 1];
  const U = Math.floor(toAmount(slots) ?? 0);
  const T = Math.min(U, Math.floor(toAmount(goal) ?? U));
  const k0 = Math.min(T, Math.floor(toAmount(done) ?? 0));
  const r0 = left === "" ? U - k0 : Math.min(U - k0, Math.floor(toAmount(left) ?? 0));
  const per1000 = toAmount(prices.trace) ?? 0;
  const opt = (s: string) => {
    const v = toAmount(s);
    return v && v > 0 ? v : null;
  };

  const input: ScrollInput = {
    gear, level: lv, rate: rt, slots: U, goal: T, done: k0, left: r0, dexterity: toAmount(dexterity) ?? 0, guild, fearless, fever, traceHalf,
    tracePrice: per1000 > 0 ? per1000 / 1000 : 1, innocent, white10: opt(prices.white10), white5: opt(prices.white5), innocent50: opt(prices.innocent50),
  };
  const key = JSON.stringify(input);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- 입력 전체를 key 로 비교
  const result = useMemo(() => (U > 0 && T > 0 && U <= 15 ? solveScroll(input) : null), [key]);
  const p = successRate(input);
  const byMeso = per1000 > 0;
  const auction = result ? result.uses.white10 + result.uses.white5 + result.uses.innocent50 > 0.005 : false;
  const cost = (n: number) => (byMeso ? `${formatKo(n)} 메소` : `주흔 ${formatKo(n)}개`);
  const setPrice = (k: keyof Prices) => (v: string) => priceStore.set({ ...prices, [k]: v });

  return (
    <>
      <Columns>
        <Section title="조건">
          {modes}
          <div className="flex flex-col gap-group">
            <h3 className="font-medium">장비</h3>
            <GearPicker
              part={part}
              item={item}
              hide={NO_SCROLL}
              onPart={setPart}
              onItem={(it) => {
                setItem(it.id);
                setLevel(it.level);
                setSlots(String(it.slots));
              }}
            />
            <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
              <ChipRow label="장비 레벨">
                {levels.map((l) => <Chip key={l} on={lv === l} onClick={() => (setLevel(l), setItem(null))}>{l}제</Chip>)}
              </ChipRow>
              <ChipRow label="주문서">
                {rates.map((r) => <Chip key={r} on={rt === r} onClick={() => setRate(r)}>{r}%</Chip>)}
              </ChipRow>
            </div>
            <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
              <Labeled label="총 업그레이드 횟수">
                <AmountInput aria-label="총 업그레이드 횟수" unit="회" value={slots} onValue={setSlots} placeholder="8" className="w-24" />
              </Labeled>
              <Labeled label="목표 성공">
                <AmountInput aria-label="목표 성공 횟수" unit="작" value={goal} onValue={setGoal} placeholder={String(U)} className="w-24" />
              </Labeled>
              <Labeled label="지금 성공">
                <AmountInput aria-label="지금 성공 횟수" unit="작" value={done} onValue={setDone} placeholder="0" className="w-24" />
              </Labeled>
              <Labeled label="남은 업횟">
                <AmountInput aria-label="남은 업그레이드 횟수" unit="회" value={left} onValue={setLeft} placeholder={String(U - k0)} className="w-24" />
              </Labeled>
            </div>
            {U > 15 && <p className="text-xs text-danger-text">업그레이드 횟수는 15회까지 계산해요..</p>}
          </div>

          <div className="flex flex-col gap-group border-t pt-group">
            <h3 className="font-medium">성공 확률 {(p * 100).toFixed(1)}%</h3>
            <Labeled label="손재주 레벨">
              <AmountInput aria-label="손재주 레벨" value={dexterity} onValue={setDexterity} placeholder="0" className="w-24" />
            </Labeled>
            <ChipRow label="이벤트·버프">
              <Chip on={fever} onClick={() => setFever(!fever)}>피버타임</Chip>
              <Chip on={guild} onClick={() => setGuild(!guild)}>길드 강화의 달인 +4%p</Chip>
              <Chip on={fearless} onClick={() => setFearless(!fearless)}>실패를 두려워하지 않는 4%</Chip>
            </ChipRow>
          </div>

          <div className="flex flex-col gap-group border-t pt-group">
            <h3 className="font-medium">가격</h3>
            <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
              <Labeled label="주문의 흔적 1,000개">
                <AmountInput aria-label="주문의 흔적 1000개 가격" unit="메소" value={prices.trace} onValue={setPrice("trace")} placeholder="비우면 개수로" className="w-40" />
              </Labeled>
              <ChipRow label="이노센트">
                <Chip on={innocent === "innocent"} onClick={() => setInnocent("innocent")}>이노센트 ({num(INNOCENT_TRACES.innocent)})</Chip>
                <Chip on={innocent === "ark"} onClick={() => setInnocent("ark")}>아크 이노센트 ({num(INNOCENT_TRACES.ark)})</Chip>
              </ChipRow>
            </div>
            <ChipRow label="이벤트">
              <Chip on={traceHalf} onClick={() => setTraceHalf(!traceHalf)}>썬데이 주문의 흔적 반값</Chip>
            </ChipRow>
            {byMeso && (
              <div className="flex flex-col gap-tight text-sm">
                <span className="font-medium">경매장 주문서 (넣으면 견줌)</span>
                <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
                  <AmountInput aria-label="순백 10% 가격" unit="메소" value={prices.white10} onValue={setPrice("white10")} placeholder="순백 10%" className="w-36" />
                  <AmountInput aria-label="순백 5% 가격" unit="메소" value={prices.white5} onValue={setPrice("white5")} placeholder="순백 5%" className="w-36" />
                  <AmountInput aria-label="이노센트 50% 가격" unit="메소" value={prices.innocent50} onValue={setPrice("innocent50")} placeholder="이노 50%" className="w-36" />
                </div>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              작 1번 주흔 {num(TRACES[gear][lv]?.[rt] ?? 0)}개 · 순백 100% {num(WHITE_TRACES)}개{traceHalf && " (반값 전)"}
            </p>
          </div>
        </Section>

        <Section title="결과">
          {!result ? (
            <EmptyState title="업그레이드 횟수와 목표를 넣어 주세요" />
          ) : result.policy.length === 0 ? (
            <EmptyState title="이미 목표를 채웠어요." />
          ) : (
            <>
              <Headline label={`${T}작 완성 기대값 (평균)`} value={cost(result.meso)} sub={byMeso ? `주문의 흔적 ${formatKo(result.traces)}개${auction ? " + 경매장 주문서" : ""}` : "흔적 가격을 넣으면 메소로 보여 줘요"} />
              <QuantileCurve quantiles={byMeso ? result.dist.meso : result.dist.traces} mean={byMeso ? result.meso : result.traces} text={cost} label="확률별 주문서 비용" />
              <InfoList
                items={[
                  ["평균 작 횟수", `${result.uses.scroll.toFixed(1)}번`],
                  ...(["white100", "white10", "white5", "innocent", "innocent50"] as ActionKind[])
                    .filter((k) => result.uses[k] > 0.005)
                    .map((k): [string, string] => [`평균 ${k === "innocent" && innocent === "ark" ? "아크 이노센트" : ACTION_NAMES[k]}`, `${result.uses[k].toFixed(2)}장`]),
                ]}
              />
            </>
          )}
        </Section>
      </Columns>
      {result && result.policy.length > 0 && (
        <Section title="상태별 할 일">
          <PolicyTable result={result} start={{ k: k0, r: r0 }} cost={cost} />
        </Section>
      )}
    </>
  );
}

function PolicyTable({ result, start, cost }: { result: NonNullable<ReturnType<typeof solveScroll>>; start: { k: number; r: number }; cost: (n: number) => string }) {
  const cols = result.policy[0]?.length ?? 0;
  return (
    <div className="flex flex-col gap-inline">
      <p className="text-xs text-muted-foreground">세로 성공 횟수 · 가로 남은 업그레이드</p>
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-inline py-tight text-left font-normal whitespace-nowrap">성공 / 남은</th>
              {Array.from({ length: cols }, (_, r) => <th key={r} scope="col" className="px-inline py-tight text-center font-normal">{r}</th>)}
            </tr>
          </thead>
          <tbody>
            {result.policy.map((row, k) => (
              <tr key={k} className="border-b last:border-0">
                <th scope="row" className="px-inline py-tight text-left font-medium whitespace-nowrap">{k}작</th>
                {row.map((a, r) => (
                  <td
                    key={r}
                    title={result.values[k][r] !== null ? `남은 평균 ${cost(result.values[k][r]!)}` : undefined}
                    className={cn("px-inline py-tight text-center whitespace-nowrap", a && ACTION_CLASS[a], k === start.k && r === start.r && "bg-primary-soft")}
                  >
                    {a ? ACTION_NAMES[a] : ""}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
