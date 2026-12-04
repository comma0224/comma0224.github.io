"use client";

import { useMemo } from "react";
import { SimpleTable } from "@/components/kit/simple-table";
import { num } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import { type Flame, lineScore, type OptionId, optionList, scoreDist, successRate, tail, type Weights } from "@/lib/maple/flame";

// 개수별로 기대할 수 있는 추옵 — 보스 장비, 위 '장비 레벨' 기준. 방어구·장신구는 지금 환산 비율의 점수(N급), 무기는 공격력(마력) N추
// 무기는 1,000개급부터 모두 같은 값이 나온다(평균 1추: 영환 475개·심연 158개, 강환은 1추가 없어 2추 34개 — 맞는 값)

const FLAMES: Flame[] = ["powerful", "black", "abyss"];
const TIERS = [1_000, 5_000, 10_000, 100_000];
const SHORT: Record<Flame, string> = { powerful: "강환·타환", black: "영환·검환·재설정", abyss: "심연" };
const grade = (s: number) => `${Math.round(s * 10) / 10}급`;
const count = (n: number) => (n >= 1e4 ? `${formatKo(n)}개` : `${num(Math.round(n))}개`);
const tierName = (n: number) => `${n >= 1e4 ? `${n / 1e4}만` : num(n)}개급`;

interface Cell {
  label: string;
  mean: number | null;
}

export function FlamePresets({ weapon, magic, weights, level }: { weapon: boolean; magic: boolean; weights: Weights; level: number }) {
  const key = JSON.stringify({ weapon, magic, weights, level });

  // 줄[개수 단계][불꽃]
  const rows = useMemo(() => {
    const att: OptionId = magic ? "matt" : "att";
    if (weapon) {
      // 추마다 1개 확률 — 보스 무기 7단계 = 1추
      const rate = (f: Flame, chu: number) => successRate(true, true, f, (ls) => ls.some((l) => l.id === att && l.stage >= 8 - chu), [att]);
      const byFlame = FLAMES.map((f) => [1, 2, 3, 4, 5].map((chu) => rate(f, chu)));
      const best = (f: number, n: number): Cell => {
        const chu = [1, 2, 3, 4, 5].find((c) => byFlame[f][c - 1] > 0 && 1 / byFlame[f][c - 1] <= n);
        return chu ? { label: `${chu}추`, mean: 1 / byFlame[f][chu - 1] } : { label: "-", mean: null };
      };
      const end = FLAMES.map((f): Cell => {
        const p = successRate(true, true, f, (ls) => ls.some((l) => l.id === att && l.stage === 7) && ls.some((l) => l.id === "boss" && l.stage === 7) && ls.some((l) => l.id === "dmg" && l.stage === 7), [att, "boss", "dmg"]);
        return p > 0 ? { label: "1추 + 보공 14% + 뎀 7%", mean: 1 / p } : { label: "안 나와요", mean: null };
      });
      return [...TIERS.map((n) => ({ name: tierName(n), cells: FLAMES.map((_, i) => best(i, n)) })), { name: "종결", cells: end }];
    }
    const score = (id: OptionId, s: number) => lineScore(id, s, level, weights, magic);
    const rel = optionList(false).filter((id) => [3, 4, 5, 6, 7].some((s) => score(id, s) > 0));
    const tails = FLAMES.map((f) => tail(scoreDist(false, true, f, score, rel)));
    const at = (f: number, n: number): Cell => {
      const hit = tails[f].find(([, p]) => p >= 1 / n);
      return hit ? { label: grade(hit[0]), mean: 1 / hit[1] } : { label: "-", mean: null };
    };
    // 종결 = 나올 수 있는 가장 높은 점수
    const top = Math.max(...tails.map((t) => t[0]?.[0] ?? 0));
    const end = tails.map((t): Cell => {
      const p = t.find(([s]) => s >= top)?.[1];
      return p ? { label: grade(top), mean: 1 / p } : { label: "안 나와요", mean: null };
    });
    return [...TIERS.map((n) => ({ name: tierName(n), cells: FLAMES.map((_, i) => at(i, n)) })), { name: "종결", cells: end }];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 입력 전체를 key 로 비교
  }, [key]);

  return (
    <div className="flex flex-col gap-inline">
      <p className="text-xs text-muted-foreground">보스 장비 {level}제 · 불꽃 개수별 {weapon ? `${magic ? "마력" : "공격력"} 추` : "점수"} · 아래는 평균 개수</p>
      <SimpleTable
        head={["", ...FLAMES.map((f) => SHORT[f])]}
        rows={rows.map((r) => [
          <span key="n" className="font-medium whitespace-nowrap">{r.name}</span>,
          ...r.cells.map((c, i) => (
            <span key={i} className="flex flex-col font-mono tabular-nums">
              <span className="font-semibold whitespace-nowrap">{c.label}</span>
              {c.mean !== null && <span className="text-xs whitespace-nowrap text-muted-foreground">평균 {count(c.mean)}</span>}
            </span>
          )),
        ])}
      />
    </div>
  );
}
