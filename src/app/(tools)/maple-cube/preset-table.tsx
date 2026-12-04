"use client";

import { useEffect, useMemo, useState } from "react";
import { SimpleTable } from "@/components/kit/simple-table";
import { Chip } from "@/components/maple/chip";
import { EmptyState, LoadError, Spinner } from "@/components/status";
import { sig3 } from "@/lib/format";
import { formatKo } from "@/lib/ko-number";
import { levelKey, loadCubeTable, type Pot, resetCost, type Table, triesAt } from "@/lib/maple/cube";
import { count, PRESET_GROUPS, presetDesc, presetRates, tierOf } from "./presets";

// 많이 찾는 목표 표 — 레전드리에서 한 번 재설정해 나올 확률·평균 횟수·메소 재설정 비용(블랙 큐브·에디셔널 큐브도 횟수는 같음)
const LEVELS = [200, 250];
const pct = (p: number) => `${sig3(p * 100)}%`;

export function PresetTable() {
  const [groupId, setGroupId] = useState(PRESET_GROUPS[0].id);
  const [level, setLevel] = useState(200);
  const [data, setData] = useState<Partial<Record<Pot, Record<string, Table> | null>>>({});
  const group = PRESET_GROUPS.find((g) => g.id === groupId)!;
  const [partPick, setPartPick] = useState<number | null>(null);
  const part = group.parts?.some((x) => x.part === partPick) ? partPick! : group.part;

  useEffect(() => {
    if (data[group.pot] !== undefined) return;
    let alive = true;
    loadCubeTable<Record<string, Table>>(`${group.pot}-4`)
      .then((d) => alive && setData((prev) => ({ ...prev, [group.pot]: d })))
      .catch(() => alive && setData((prev) => ({ ...prev, [group.pot]: null })));
    return () => {
      alive = false;
    };
  }, [group.pot, data]);

  const table = data[group.pot]?.[`${part}-${levelKey(level)}`];
  const rates = useMemo(() => (table ? presetRates(group, table) : null), [group, table]);
  const tier = useMemo(() => (table ? tierOf(table) : null), [table]);
  const cost = resetCost(group.pot, level, 4);

  return (
    <div className="flex flex-col gap-inline">
      <div className="flex flex-wrap items-center gap-tight">
        {PRESET_GROUPS.map((g) => <Chip key={g.id} on={groupId === g.id} onClick={() => setGroupId(g.id)}>{g.name}</Chip>)}
        <span className="mx-tight h-4 border-l" aria-hidden />
        {LEVELS.map((l) => <Chip key={l} on={level === l} onClick={() => setLevel(l)}>{l}제</Chip>)}
      </div>
      {group.parts && (
        <div className="flex flex-wrap items-center gap-tight">
          {group.parts.map((x) => <Chip key={x.part} on={part === x.part} onClick={() => setPartPick(x.part)}>{x.name}</Chip>)}
        </div>
      )}
      <p className="text-xs text-muted-foreground">레전드리 {group.pot === "black" ? "윗잠" : "에디셔널"} 1회 확률 · 메소 1회 {formatKo(cost)} · {group.basis}</p>
      {data[group.pot] === undefined ? (
        <div className="flex justify-center py-section"><Spinner /></div>
      ) : data[group.pot] === null ? (
        <LoadError error="확률표를 받지 못했어요.. 새로고침해 주세요." />
      ) : !rates ? (
        <EmptyState />
      ) : (
        <SimpleTable
          head={["목표", "1회 확률", "평균", "90% 안에", "메소 재설정 평균"]}
          rows={group.presets.map((p, i) => {
            const r = rates[i];
            return [
              <span key="n" className="flex min-w-36 flex-col">
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground">{tier && presetDesc(p, tier)}</span>
              </span>,
              <span key="p" className="font-mono whitespace-nowrap tabular-nums">{r ? pct(r) : "-"}</span>,
              <span key="m" className="font-mono font-semibold whitespace-nowrap tabular-nums">{r ? count(1 / r) : "-"}</span>,
              <span key="q" className="font-mono whitespace-nowrap tabular-nums">{r ? count(triesAt(r, 0.9)) : "-"}</span>,
              <span key="c" className="font-mono whitespace-nowrap tabular-nums">{r ? `${formatKo(cost / r)} 메소` : "-"}</span>,
            ];
          })}
        />
      )}
    </div>
  );
}
