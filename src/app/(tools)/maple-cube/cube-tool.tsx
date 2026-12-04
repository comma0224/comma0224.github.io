"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AmountInput, toAmount } from "@/components/kit/amount-input";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Labeled } from "@/components/kit/labeled";
import { Pick } from "@/components/kit/pick";
import { QuantileCurve } from "@/components/kit/quantile-curve";
import { SimpleTable } from "@/components/kit/simple-table";
import { Chip, ChipRow } from "@/components/maple/chip";
import { GearPicker } from "@/components/maple/gear-picker";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { EmptyState, LoadError, Spinner } from "@/components/status";
import { Button } from "@/components/ui/button";
import { sig3 } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import {
  ceilingAt, ceilingMean, type Goal, goalKeys, type Grade, GRADE_NAMES, identifyCost, identifyFreeable, levelKey, loadCubeTable, LOW_CUBE, METHODS, PARTS, type Pot, POT_NAMES, resetCost,
  successRate, type Table,
} from "@/lib/maple/cube";
import { type GearPart } from "@/lib/maple/gear";
import { geometricQuantiles } from "@/lib/quantiles";
import { PresetTable } from "./preset-table";
import { count } from "./presets";

type Mode = "option" | "grade";
// 돌리는 것 — 메소 재설정 · 블랙(에디셔널·화이트) 큐브 · 실버(브론즈 에디셔널) 큐브
type Spin = "reset" | "cube" | "low";
type Data = Record<string, Table>;

const keyLabel = (k: string) => k.replace(/초$/, " (초)").replace("+올스탯%", "% + 올스탯%").replace("%%", "%");
const pct = (p: number) => `${sig3(p * 100)}%`;
const LEVELS = [100, 140, 150, 160, 200, 250];
// 부위는 공통 장비 고르기의 종류 → 확률표 부위 번호(PARTS 1부터)
const partNo = (p: GearPart) => PARTS.findIndex((x) => x.startsWith(p)) + 1;
const gradeOptions = (list: Grade[]) => list.map((x) => ({ value: String(x), label: GRADE_NAMES[x] }));
const NO_KEY = "none";

export function CubeTool() {
  const [pot, setPot] = useState<Pot>("black");
  const [gearPart, setGearPart] = useState<GearPart>("무기");
  const [item, setItem] = useState<number | null>(null);
  const part = partNo(gearPart);
  const [level, setLevel] = useState(200);
  const [mode, setMode] = useState<Mode>("option");
  const [grade, setGrade] = useState<Grade>(4);
  const [prime, setPrime] = useState(false);
  const [first, setFirst] = useState("");
  const [sets, setSets] = useState<Goal[][]>([[{ key: "공격력%", min: 30 }]]);
  const [spin, setSpin] = useState<Spin>("reset");
  const [cubePrice, setCubePrice] = useState("");
  const [lowPrice, setLowPrice] = useState("");
  const [freeIdentify, setFreeIdentify] = useState(false);
  const [from, setFrom] = useState<Grade>(3);
  const [to, setTo] = useState<Grade>(4);
  const [loaded, setLoaded] = useState<{ key: string; data: Data | null } | null>(null);

  const lowCube = LOW_CUBE[pot];
  const low = !prime && spin === "low";
  const maxGrade: Grade = low ? lowCube.maxGrade : 4;
  const g: Grade = prime ? 4 : (Math.min(grade, maxGrade) as Grade);
  const fileKey = `${low ? lowCube.file : pot}-${g}`;
  useEffect(() => {
    if (mode !== "option") return;
    let alive = true;
    loadCubeTable<Data>(fileKey)
      .then((data) => alive && setLoaded({ key: fileKey, data }))
      .catch(() => alive && setLoaded({ key: fileKey, data: null })); // 실패 — 계속 '받는 중'으로 두지 않음
    return () => {
      alive = false;
    };
  }, [fileKey, mode]);
  const table = loaded?.key === fileKey ? loaded.data?.[`${part}-${levelKey(level)}`] : undefined;
  const missing =
    loaded?.key === fileKey && !loaded.data ? <LoadError error="확률표를 받지 못했어요.. 새로고침해 주세요." /> : loaded?.key === fileKey ? <EmptyState /> : <div className="flex justify-center py-section"><Spinner /></div>;
  const keys = useMemo(() => (table ? goalKeys(table) : []), [table]);
  const firstLine = prime && table ? (table[0].some(([t]) => t === first) ? first : table[0][0][0]) : null;

  const rate = useMemo(() => (table ? successRate(table, sets, firstLine) : 0), [table, sets, firstLine]);
  // 소비 큐브(실버·브론즈)는 1회마다 감정 메소가 더 듦 — 큐브 가격이 비면 감정 비용만 따로
  const identify = freeIdentify && identifyFreeable(level) ? 0 : identifyCost(level);
  const cubeOnly = prime || spin === "cube" ? toAmount(cubePrice) : low ? toAmount(lowPrice) : resetCost(pot, level, g);
  const price = low && cubeOnly ? cubeOnly + identify : cubeOnly;
  const freeChip = identifyFreeable(level) && (
    <Chip on={freeIdentify} onClick={() => setFreeIdentify(!freeIdentify)}>{level <= 120 ? "감정 무료 (통찰력)" : "감정 무료 (감정 돋보기)"}</Chip>
  );

  const setGoal = (si: number, gi: number, patch: Partial<Goal>) => setSets(sets.map((s, i) => (i === si ? s.map((x, j) => (j === gi ? { ...x, ...patch } : x)) : s)));

  return (
    <>
      <Columns>
        <Section title="조건">
          <div className="flex flex-col gap-group">
            <h3 className="font-medium">장비</h3>
            <ChipRow label="잠재능력">
              {(["black", "addi"] as Pot[]).map((p) => <Chip key={p} on={pot === p} onClick={() => setPot(p)}>{POT_NAMES[p]}</Chip>)}
            </ChipRow>
            <GearPicker
              part={gearPart}
              item={item}
              onPart={setGearPart}
              onItem={(it) => {
                setItem(it.id);
                setLevel(it.level);
              }}
            />
            <ChipRow label="장비 레벨">
              {LEVELS.map((l) => <Chip key={l} on={level === l} onClick={() => (setLevel(l), setItem(null))}>{l}제</Chip>)}
            </ChipRow>
            <ChipRow label="계산">
              <Chip on={mode === "option"} onClick={() => setMode("option")}>옵션 뽑기</Chip>
              <Chip on={mode === "grade"} onClick={() => setMode("grade")}>등급 올리기</Chip>
            </ChipRow>
          </div>

          {mode === "option" ? (
            <div className="flex flex-col gap-group border-t pt-group">
              <h3 className="font-medium">목표 옵션</h3>
              <div className="flex flex-wrap items-center gap-x-group gap-y-inline">
                <Pick aria-label="잠재 등급" className="w-32" disabled={prime} options={gradeOptions(([1, 2, 3, 4] as Grade[]).filter((x) => x <= maxGrade))} value={String(g)} onChange={(v) => setGrade(Number(v) as Grade)} />
                <Chip on={prime} onClick={() => setPrime(!prime)}>{pot === "black" ? "프라임 큐브 (첫 줄 고정)" : "프라임 에디셔널 큐브 (첫 줄 고정)"}</Chip>
              </div>
              {prime && table && (
                <Labeled label="지금 첫 줄">
                  <Pick aria-label="지금 첫 줄" options={table[0].map(([t]) => ({ value: t, label: t }))} value={firstLine ?? table[0][0][0]} onChange={setFirst} />
                </Labeled>
              )}
              {!table
                ? missing
                : sets.map((set, si) => (
                    <div key={si} className="flex flex-col gap-tight">
                      <h4 className="text-sm font-medium">세트 {si + 1}{sets.length > 1 && " (세트 중 하나만 채우면 성공)"}</h4>
                      {set.map((goal, gi) => (
                        <div key={gi} className="flex flex-wrap items-center gap-inline">
                          <Pick
                            aria-label="옵션"
                            className="min-w-0 flex-1 basis-48"
                            options={[...(keys.includes(goal.key) ? [] : [{ value: NO_KEY, label: "옵션 고르기" }]), ...keys.map((k) => ({ value: k, label: keyLabel(k) }))]}
                            value={keys.includes(goal.key) ? goal.key : NO_KEY}
                            onChange={(v) => v !== NO_KEY && setGoal(si, gi, { key: v })}
                          />
                          <AmountInput aria-label="합계 이상" unit="이상" value={String(goal.min)} onValue={(v) => setGoal(si, gi, { min: Number(v) || 0 })} className="w-28" />
                          <RemoveButton label="조건 빼기" onClick={() => setSets(sets.map((s, i) => (i === si ? s.filter((_, j) => j !== gi) : s)).filter((s) => s.length))} />
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-inline">
                        <Button size="sm" variant="outline" onClick={() => setSets(sets.map((s, i) => (i === si ? [...s, { key: keys[0], min: 1 }] : s)))}>조건 추가</Button>
                        {si === sets.length - 1 && <Button size="sm" variant="outline" onClick={() => setSets([...sets, [{ key: keys[0], min: 1 }]])}>세트 추가</Button>}
                      </div>
                    </div>
                  ))}
              {sets.length === 0 && table && <Button size="sm" variant="outline" onClick={() => setSets([[{ key: keys[0], min: 1 }]])}>세트 추가</Button>}
              <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
                {!prime && (
                  <ChipRow label="돌리는 것">
                    <Chip on={spin === "reset"} onClick={() => setSpin("reset")}>메소 재설정</Chip>
                    <Chip on={spin === "cube"} onClick={() => setSpin("cube")}>{pot === "black" ? "블랙 큐브" : "에디셔널·화이트 큐브"}</Chip>
                    <Chip on={spin === "low"} onClick={() => setSpin("low")}>{lowCube.name}</Chip>
                  </ChipRow>
                )}
                {(prime || spin !== "reset") && (
                  <Labeled label="큐브 1개">
                    <AmountInput aria-label="큐브 가격" unit="메소" value={low ? lowPrice : cubePrice} onValue={low ? setLowPrice : setCubePrice} placeholder="비우면 횟수만" className="w-40" />
                  </Labeled>
                )}
                {low && freeChip}
              </div>
            </div>
          ) : (
            <GradeInputs pot={pot} from={from} to={to} setFrom={setFrom} setTo={setTo} cubePrice={cubePrice} setCubePrice={setCubePrice} lowPrice={lowPrice} setLowPrice={setLowPrice} freeChip={freeChip} />
          )}
        </Section>

        <Section title="결과">
          {mode === "grade" ? (
            <GradeResult pot={pot} level={level} from={from} to={to} cubePrice={toAmount(cubePrice)} lowPrice={toAmount(lowPrice)} identify={identify} />
          ) : !table ? (
            missing
          ) : !sets.some((set) => set.length) ? (
            <EmptyState title="목표 옵션을 넣어 주세요" />
          ) : rate <= 0 ? (
            <EmptyState title="이 목표는 나올 수 없어요.." />
          ) : (
            <>
              <Headline
                label="평균"
                value={count(1 / rate)}
                sub={
                  price
                    ? `${formatKo(price / rate)} 메소 (1회 ${formatKo(price)}${low && identify ? ` — 감정 ${formatKo(identify)} 포함` : ""})`
                    : low && identify
                      ? `감정만 ${formatKo(identify / rate)} 메소 (큐브 가격을 넣으면 합쳐요)`
                      : "큐브 가격을 넣으면 비용도 보여 줘요"
                }
              />
              <QuantileCurve
                quantiles={geometricQuantiles(rate).map((n) => (price ? n * price : n))}
                mean={price ? price / rate : 1 / rate}
                text={(v) => (price ? `${formatKo(v)} 메소 · ${count(v / price)}` : count(v))}
                label="확률별 큐브 횟수"
              />
              <InfoList
                items={[
                  ["1회 성공 확률", <span key="p" className="font-mono">{pct(rate)}</span>],
                  ...(low ? [["감정 1회", <span key="i" className="font-mono">{identify ? `${formatKo(identify)} 메소` : "무료"}</span>] as [string, ReactNode]] : []),
                ]}
              />
              {g < maxGrade && <p className="text-xs text-muted-foreground">돌리는 중 등급 상승은 빼고 계산해요.</p>}
            </>
          )}
        </Section>
      </Columns>
      <Section title="많이 찾는 목표">
        <PresetTable />
      </Section>
    </>
  );
}

function GradeInputs({ pot, from, to, setFrom, setTo, cubePrice, setCubePrice, lowPrice, setLowPrice, freeChip }: {
  pot: Pot;
  from: Grade;
  to: Grade;
  setFrom: (g: Grade) => void;
  setTo: (g: Grade) => void;
  cubePrice: string;
  setCubePrice: (v: string) => void;
  lowPrice: string;
  setLowPrice: (v: string) => void;
  freeChip: ReactNode;
}) {
  const lowCube = LOW_CUBE[pot];
  return (
    <div className="flex flex-col gap-group border-t pt-group">
      <h3 className="font-medium">등급</h3>
      <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
        <Labeled label="지금">
          <Pick aria-label="지금 등급" className="w-28" options={gradeOptions([1, 2, 3])} value={String(from)} onChange={(v) => setFrom(Number(v) as Grade)} />
        </Labeled>
        <Labeled label="목표">
          <Pick aria-label="목표 등급" className="w-28" options={gradeOptions([2, 3, 4])} value={String(to)} onChange={(v) => setTo(Number(v) as Grade)} />
        </Labeled>
        <Labeled label={pot === "black" ? "블랙 큐브 1개" : "에디셔널·화이트 큐브 1개"}>
          <AmountInput aria-label="큐브 가격" unit="메소" value={cubePrice} onValue={setCubePrice} placeholder="비우면 횟수만" className="w-40" />
        </Labeled>
        {to <= lowCube.maxGrade && (
          <Labeled label={`${lowCube.name} 1개`}>
            <AmountInput aria-label={`${lowCube.name} 가격`} unit="메소" value={lowPrice} onValue={setLowPrice} placeholder="비우면 횟수만" className="w-40" />
          </Labeled>
        )}
        {to <= lowCube.maxGrade && freeChip}
      </div>
    </div>
  );
}

function GradeResult({ pot, level, from, to, cubePrice, lowPrice, identify }: { pot: Pot; level: number; from: Grade; to: Grade; cubePrice: number | null; lowPrice: number | null; identify: number }) {
  if (to <= from) return <EmptyState title="지금보다 높은 목표 등급을 골라 주세요" />;
  // 최고 등급이 목표보다 낮은 큐브(실버·브론즈)는 뺀다
  const methods = METHODS.filter((m) => m.pot === pot && m.up.length >= to - 1);
  const lowMethod = methods.find((m) => m.low);
  const rows = methods.flatMap((m) =>
    Array.from({ length: to - from }, (_, i) => {
      const g = (from + i) as Grade;
      const p = m.up[g - 1];
      const n = m.ceiling[g - 1];
      const mean = ceilingMean(p, n);
      const unit = m.meso ? resetCost(pot, level, g) : m.low ? (lowPrice ? lowPrice + identify : null) : cubePrice;
      return { m, g, p, n, mean, half: ceilingAt(p, n, 0.5), cost: unit ? unit * mean : null, max: unit && Number.isFinite(n) ? unit * n : null };
    }),
  );
  const totals = methods.map((m) => {
    const rs = rows.filter((r) => r.m === m);
    const cost = rs.every((r) => r.cost !== null) ? rs.reduce((s, r) => s + r.cost!, 0) : null;
    const max = rs.every((r) => r.max !== null) ? rs.reduce((s, r) => s + r.max!, 0) : null;
    return { m, tries: rs.reduce((s, r) => s + r.mean, 0), cost, max };
  });
  const mono = (v: string) => <span className="font-mono whitespace-nowrap tabular-nums">{v}</span>;
  return (
    <div className="flex flex-col gap-group">
      <SimpleTable
        head={[`${GRADE_NAMES[from]} → ${GRADE_NAMES[to]}`, "평균 횟수", "평균 비용", "천장까지 (최대)"]}
        rows={totals.map((t) => [t.m.name, mono(count(t.tries)), mono(t.cost !== null ? `${formatKo(t.cost)} 메소` : "-"), mono(t.max !== null ? `${formatKo(t.max)} 메소` : "-")])}
      />
      <SimpleTable
        head={["수단", "단계", "확률", "천장", "평균", "50% 안에"]}
        rows={rows.map((r) => [
          r.m.name,
          <span key="g" className="whitespace-nowrap">{GRADE_NAMES[r.g]} → {GRADE_NAMES[(r.g + 1) as Grade]}</span>,
          mono(`${(r.p * 100).toFixed(2)}%`),
          mono(Number.isFinite(r.n) ? `${r.n}번` : "없음"),
          mono(`${r.mean.toFixed(1)}번`),
          mono(`${r.half}번`),
        ])}
      />
      {lowMethod && (
        <p className="text-xs text-muted-foreground">
          {lowMethod.name}는 1회마다 감정 {identify ? `${formatKo(identify)} 메소` : "무료"}{identify && lowPrice ? " — 비용에 포함" : ""}
        </p>
      )}
    </div>
  );
}
