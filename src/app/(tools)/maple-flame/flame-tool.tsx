"use client";

import { type ReactNode, useMemo, useState } from "react";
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
import { SectionTabs } from "@/components/maple/section-tabs";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { num, sig3 } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import { type Flame, FLAME_NAMES, lineScore, type OptionId, optionList, optionValue, type Stat, STATS, successRate, type Weights } from "@/lib/maple/flame";
import { type GearPart } from "@/lib/maple/gear";
import { geometricQuantiles } from "@/lib/quantiles";
import { FlamePresets } from "./presets";

// 가격 비교는 검은 불꽃(300만 메소 고정)과 심연 둘만(사용자 10-31)
const FLAMES: Flame[] = ["black", "abyss"];
const BLACK_PRICE = 3_000_000;
const count = (n: number) => `${num(Math.round(n))}개`;
const pct = (p: number) => `${sig3(p * 100)}%`;
/** 보스 장비 단계 → N추 (7단계 = 1추) */
const chu = (stage: number) => 8 - stage;
const LEVELS = [130, 140, 150, 160, 200, 250];
// 추옵이 없는 부위는 종류에서 뺀다
const NO_FLAME: GearPart[] = ["보조무기", "엠블렘", "어깨장식", "반지", "기계심장"];
const shortName = (f: Flame) => FLAME_NAMES[f].split(" / ")[0];
const OPTION_NAME: Partial<Record<OptionId, string>> = { HP: "최대 HP", att: "공격력", matt: "마력", boss: "보스 데미지", dmg: "데미지", all: "올스탯" };

export function FlameTool() {
  const [boss, setBoss] = useState(true);
  const [level, setLevel] = useState(200);
  const [part, setPart] = useState<GearPart>("모자");
  const [item, setItem] = useState<number | null>(null);
  const weapon = part === "무기";
  const [tab, setTab] = useState<"presets" | "stages">("presets");
  const [main, setMain] = useState<Stat>("STR");
  const [sub, setSub] = useState<Stat>("DEX");
  const [magic, setMagic] = useState(false);
  const [w, setW] = useState({ subW: "0", attW: "4", allW: "10", hpW: "0" });
  const [target, setTarget] = useState("140");
  const [attChu, setAttChu] = useState(2);
  const [bossMin, setBossMin] = useState(0);
  const [dmgMin, setDmgMin] = useState(0);
  const [abyssPrice, setAbyssPrice] = useState("");

  const weights: Weights = { main, sub, mainW: 1, subW: toAmount(w.subW) ?? 0, attW: toAmount(w.attW) ?? 0, allW: toAmount(w.allW) ?? 0, hpW: toAmount(w.hpW) ?? 0 };
  const goal = toAmount(target) ?? 140; // 비우면 자리 표시(140급)대로 — 0 이면 늘 성공으로 나와서
  const stages = boss ? [7, 6, 5, 4, 3] : [5, 4, 3, 2, 1];
  const key = JSON.stringify({ weapon, boss, level, weights, goal, attChu, bossMin, dmgMin, magic });

  const rates = useMemo(() => {
    const att: OptionId = magic ? "matt" : "att";
    return FLAMES.map((f) => {
      if (weapon) {
        const minStage = boss ? 8 - attChu : 6 - attChu;
        const rel: OptionId[] = [att, ...(bossMin ? (["boss"] as OptionId[]) : []), ...(dmgMin ? (["dmg"] as OptionId[]) : [])];
        return successRate(true, boss, f, (ls) => {
          const at = (id: OptionId) => ls.find((l) => l.id === id);
          const a = at(att);
          if (!a || a.stage < minStage) return false;
          if (bossMin && (!at("boss") || optionValue("boss", level, at("boss")!.stage) < bossMin)) return false;
          if (dmgMin && (!at("dmg") || at("dmg")!.stage < dmgMin)) return false;
          return true;
        }, rel);
      }
      const rel = optionList(false).filter((id) => [1, 2, 3, 4, 5, 6, 7].some((s) => lineScore(id, s, level, weights, magic) > 0));
      return successRate(false, boss, f, (ls) => ls.reduce((s, l) => s + lineScore(l.id, l.stage, level, weights, magic), 0) >= goal, rel);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 입력 전체를 key 로 비교
  }, [key]);

  const priceOf = (f: Flame) => (f === "black" ? BLACK_PRICE : toAmount(abyssPrice));
  const best = FLAMES.reduce((b, f, i) => {
    const price = priceOf(f);
    const v = price && rates[i] > 0 ? price / rates[i] : null;
    return v !== null && (b === null || v < b.v) ? { f, v, p: rates[i], price: price! } : b;
  }, null as { f: Flame; v: number; p: number; price: number } | null);

  const stageRows = optionList(weapon).filter((id) => !["level", "def", "speed", "jump", "MP"].includes(id) && !(weapon && (id === "att" || id === "matt")));
  const statOptions = (list: Stat[]) => list.map((s) => ({ value: s, label: s }));

  return (
    <>
      <Columns>
        <Section title="조건">
          <div className="flex flex-col gap-group">
            <h3 className="font-medium">장비</h3>
            <GearPicker
              part={part}
              item={item}
              hide={NO_FLAME}
              onPart={setPart}
              onItem={(it) => {
                setItem(it.id);
                setLevel(it.level);
                setBoss(true);
              }}
            />
            <ChipRow label="보스 장비">
              <Chip on={boss} onClick={() => (setBoss(!boss), setItem(null))}>4줄·+2단계</Chip>
            </ChipRow>
            <ChipRow label="장비 레벨">
              {LEVELS.map((l) => <Chip key={l} on={level === l} onClick={() => (setLevel(l), setItem(null))}>{l}제</Chip>)}
            </ChipRow>
            <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
              <ChipRow label="공격 종류">
                <Chip on={!magic} onClick={() => setMagic(false)}>공격력</Chip>
                <Chip on={magic} onClick={() => setMagic(true)}>마력</Chip>
              </ChipRow>
              {!weapon && (
                <>
                  <Labeled label="주스탯">
                    <Pick aria-label="주스탯" className="w-24" options={statOptions(STATS)} value={main} onChange={(v) => (setMain(v), v === sub && setSub(STATS.find((s) => s !== v)!))} />
                  </Labeled>
                  <Labeled label="부스탯">
                    <Pick aria-label="부스탯" className="w-24" options={statOptions(STATS.filter((s) => s !== main))} value={sub} onChange={setSub} />
                  </Labeled>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-group border-t pt-group">
            <h3 className="font-medium">목표</h3>
            {weapon ? (
              <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
                <Labeled label={magic ? "마력" : "공격력"}>
                  <Pick aria-label="공격력 추" className="w-32" options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n}추 이상` }))} value={String(attChu)} onChange={(v) => setAttChu(Number(v))} />
                </Labeled>
                <Labeled label="보스 데미지">
                  <Pick aria-label="보스 데미지" className="w-32" options={[{ value: "0", label: "상관없음" }, ...stages.map((s) => ({ value: String(s * 2), label: `${s * 2}% 이상` }))]} value={String(bossMin)} onChange={(v) => setBossMin(Number(v))} />
                </Labeled>
                <Labeled label="데미지">
                  <Pick aria-label="데미지" className="w-32" options={[{ value: "0", label: "상관없음" }, ...stages.map((s) => ({ value: String(s), label: `${s}% 이상` }))]} value={String(dmgMin)} onChange={(v) => setDmgMin(Number(v))} />
                </Labeled>
              </div>
            ) : (
              <>
                <Labeled label="목표 점수">
                  <AmountInput aria-label="목표 점수" unit="급" decimal value={target} onValue={setTarget} placeholder="140" className="w-28" />
                </Labeled>
                <div className="flex flex-col gap-tight text-sm">
                  <span className="font-medium">환산 비율 (주스탯 1 기준)</span>
                  <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
                    {([["subW", "부스탯 1"], ["attW", magic ? "마력 1" : "공격력 1"], ["allW", "올스탯 1%"], ["hpW", "최대 HP 1"]] as const).map(([k, label]) => (
                      <label key={k} className="flex flex-col gap-tight">
                        <span className="text-xs text-muted-foreground">{label}</span>
                        <AmountInput aria-label={label} decimal value={w[k]} onValue={(v) => setW({ ...w, [k]: v })} placeholder="0" className="w-24" />
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col gap-group border-t pt-group">
            <h3 className="font-medium">불꽃 가격 (1개)</h3>
            <div className="flex flex-wrap items-end gap-x-group gap-y-inline">
              <div className="flex flex-col gap-tight text-sm">
                <span className="font-medium">{shortName("black")}</span>
                <span className="flex h-8 items-center font-mono text-xs tabular-nums">{formatKo(BLACK_PRICE)} 메소</span>
              </div>
              <Labeled label={shortName("abyss")}>
                <AmountInput aria-label={`${FLAME_NAMES.abyss} 가격`} unit="메소" value={abyssPrice} onValue={setAbyssPrice} placeholder="0" className="w-36" />
              </Labeled>
            </div>
          </div>
        </Section>

        <Section title="결과">
          {best ? (
            <>
              <Headline label={`가장 싼 ${shortName(best.f)} · 기대값 (평균)`} value={`${formatKo(best.v)} 메소`} sub={`평균 ${count(1 / best.p)} · 1개 성공 ${pct(best.p)}`} />
              <QuantileCurve quantiles={geometricQuantiles(best.p).map((n) => n * best.price)} mean={best.v} text={(v) => `${formatKo(v)} 메소 · ${count(v / best.price)}`} label="확률별 불꽃 비용" />
            </>
          ) : rates[1] > 0 ? (
            <Headline label={`${shortName("abyss")} 평균`} value={count(1 / rates[1])} sub="심연 가격을 넣으면 검은 불꽃과 견줘요" />
          ) : (
            <EmptyState title="이 목표는 나올 수 없어요.." />
          )}
          <InfoList
            items={FLAMES.map((f, i): [string, ReactNode] => {
              const p = rates[i];
              const price = priceOf(f);
              return [
                FLAME_NAMES[f],
                p > 0 ? (
                  <span key={f} className="flex flex-col items-end">
                    <span className="whitespace-nowrap">평균 {count(1 / p)}{price ? ` · ${formatKo(price / p)} 메소` : ""}</span>
                    <span className="text-xs whitespace-nowrap text-muted-foreground">1개 {pct(p)}</span>
                  </span>
                ) : "안 나와요",
              ];
            })}
          />
        </Section>
      </Columns>

      <SectionTabs title="옵션 표" tabs={[{ key: "presets", label: "개수별 기대 옵션" }, { key: "stages", label: "단계별 옵션" }]} value={tab} onChange={setTab}>
        {tab === "presets" ? (
          <FlamePresets weapon={weapon} magic={magic} weights={weights} level={level} />
        ) : (
          <>
            <p className="text-xs text-muted-foreground">{level}제 기준{boss ? " · 보스 장비 7단계 = 1추" : ""}</p>
            <SimpleTable
              head={["옵션", ...stages.map((s) => (boss ? `${chu(s)}추 (${s})` : `${s}단계`))]}
              rows={stageRows.map((id) => [OPTION_NAME[id] ?? id, ...stages.map((s) => `${num(optionValue(id, level, s))}${["boss", "dmg", "all"].includes(id) ? "%" : ""}`)])}
            />
          </>
        )}
      </SectionTabs>
    </>
  );
}
