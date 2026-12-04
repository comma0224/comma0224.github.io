"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Headline } from "@/components/kit/headline";
import { InfoList } from "@/components/kit/info-list";
import { Notice } from "@/components/kit/notice";
import { Pick } from "@/components/kit/pick";
import { BossBadge } from "@/components/maple/boss-badge";
import { GameIcon } from "@/components/maple/game-icon";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { BOSSES, bossImage, type BossKind } from "@/lib/maple/bosses";
import { eok } from "@/lib/maple/icon";
import { isObject, localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { arrange, CHAR_LIMIT, WORLD_LIMIT } from "./crystal";

// 결정석 수익 — 캐릭터마다 보스·난이도·파티 인원을 고르면 한 주 수익. 주간·월간 결정석은 캐릭터당 12개·월드 90개까지만 팔려서
// 여럿이면 비싼 것부터 담는다(crystal.ts). 일간 보스는 한도 밖이라 따로 7회로 더한다

type Picks = Record<string, { difficulty: string; party: number }>;
interface Char {
  name: string;
  picks: Picks;
}

const KIND_LABEL: Record<BossKind, string> = { daily: "일간", weekly: "주간", monthly: "월간" };
const PARTY = [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `${n}인` }));
const NONE = "none";
const FIRST: Char[] = [{ name: "캐릭터 1", picks: {} }];

const readChars = (v: unknown): Char[] | undefined =>
  Array.isArray(v) && v.length && v.every((c) => isObject(c) && typeof c.name === "string" && isObject(c.picks)) ? (v as Char[]) : undefined;
const charsStore = localValue<Char[]>("maple-boss:chars", FIRST, readChars);
const monthlyStore = localValue("maple-boss:monthly", false, (v) => (typeof v === "boolean" ? v : undefined));

const levelOf = (boss: string, difficulty: string) => BOSSES.find((b) => b.name === boss)?.levels.find((l) => l.difficulty === difficulty);

export function BossTool() {
  const chars = charsStore.use();
  const monthly = monthlyStore.use();
  const [index, setIndex] = useState(0);
  const at = Math.min(index, chars.length - 1);
  const char = chars[at];

  const setChar = (next: Partial<Char>) => charsStore.set(chars.map((c, i) => (i === at ? { ...c, ...next } : c)));
  const setPick = (boss: string, next: Partial<Picks[string]>) => {
    const cur = char.picks[boss] ?? { difficulty: NONE, party: 1 };
    setChar({ picks: { ...char.picks, [boss]: { ...cur, ...next } } });
  };
  function add() {
    charsStore.set([...chars, { name: `캐릭터 ${chars.length + 1}`, picks: {} }]);
    setIndex(chars.length);
  }
  function remove() {
    charsStore.set(chars.length > 1 ? chars.filter((_, i) => i !== at) : FIRST);
    setIndex(Math.max(0, at - 1));
  }

  // 주간·월간 결정석은 한도 안에서 배치, 일간은 7회
  const keys = (c: Char) => Object.entries(c.picks).flatMap(([boss, p]) => (levelOf(boss, p.difficulty) ? [`${boss}|${p.difficulty}`] : []));
  // 이름이 같은 캐릭터가 있어도 섞이지 않게 차례를 앞에 붙인 열쇠로
  const named = chars.map((c, i) => ({ ...c, name: `${i}:${c.name}` }));
  const party = Object.fromEntries(named.map((c) => [c.name, Object.fromEntries(Object.entries(c.picks).map(([boss, p]) => [boss, p.party]))]));
  const result = arrange(named.map((c) => [c.name, keys(c)]), party, monthly);
  const daily = chars.reduce(
    (sum, c) => sum + Object.entries(c.picks).reduce((s, [boss, p]) => {
      const lv = levelOf(boss, p.difficulty);
      return lv?.kind === "daily" ? s + Math.floor(lv.price / Math.max(1, p.party)) * 7 : s;
    }, 0),
    0,
  );
  const dropped = result.picks.filter((p) => !p.sold);
  const mine = result.picks.filter((p) => p.character === named[at].name);
  const mineWeekly = mine.filter((p) => p.boss.kind === "weekly").length;
  const charName = (key: string) => key.slice(key.indexOf(":") + 1);

  return (
    <Columns>
      <Section title="보스" action={<Button size="sm" variant="ghost" disabled={!Object.keys(char.picks).length} onClick={() => setChar({ picks: {} })}>모두 해제</Button>}>
        <div className="flex flex-wrap items-center gap-tight">
          {chars.map((c, i) => (
            <Button key={i} size="sm" variant="outline" aria-pressed={i === at} onClick={() => setIndex(i)} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">
              {c.name || "이름 없음"}
            </Button>
          ))}
          <Button size="icon-sm" variant="ghost" aria-label="캐릭터 추가" onClick={add}><Plus /></Button>
        </div>
        <div className="flex items-center gap-inline">
          <Input aria-label="캐릭터 이름" value={char.name} maxLength={12} onChange={(e) => setChar({ name: e.target.value })} className="h-8 flex-1" />
          <RemoveButton label="캐릭터 지우기" onClick={remove} />
        </div>
        <div className="flex flex-col">
          {BOSSES.map((b) => {
            const p = char.picks[b.name] ?? { difficulty: NONE, party: 1 };
            const lv = b.levels.find((l) => l.difficulty === p.difficulty);
            const img = bossImage(b.name);
            return (
              <div key={b.name} className={cn("flex items-center gap-inline border-b py-tight last:border-0", lv && "bg-primary-soft")}>
                {img && <GameIcon src={img} size={28} />}
                <span className="min-w-0 flex-1 text-sm break-keep">{b.name}</span>
                <Pick
                  aria-label={`${b.name} 난이도`}
                  className="w-32"
                  options={[{ value: NONE, label: "안 잡음" }, ...b.levels.map((l) => ({ value: l.difficulty, label: `${l.difficulty} (${KIND_LABEL[l.kind]})` }))]}
                  value={lv ? p.difficulty : NONE}
                  onChange={(v) => setPick(b.name, { difficulty: v })}
                />
                <Pick aria-label={`${b.name} 파티 인원`} className="w-20" options={PARTY} value={String(p.party)} onChange={(v) => setPick(b.name, { party: Number(v) })} disabled={!lv} />
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="수익">
        <Headline label="한 주 수익 (모든 캐릭터)" value={`${eok(result.income + daily)} 메소`} sub={`결정석 ${result.sold} / ${WORLD_LIMIT}개${daily ? ` · 일간 7회 ${eok(daily)}` : ""}`} />
        <label className="flex items-center justify-between gap-inline text-sm">
          이번 주 월간 보스(검은 마법사)
          <Switch checked={monthly} onCheckedChange={(v) => monthlyStore.set(v)} />
        </label>
        {mineWeekly > CHAR_LIMIT && <Notice variant="warning">주간 보스는 캐릭터당 {CHAR_LIMIT}마리까지만 팔 수 있어요.. 싼 {mineWeekly - CHAR_LIMIT}마리는 빠졌어요.</Notice>}
        {dropped.length > 0 && mineWeekly <= CHAR_LIMIT && <Notice variant="warning">한도를 넘어 {dropped.length}개가 빠졌어요.. (캐릭터당 {CHAR_LIMIT}개 · 월드 {WORLD_LIMIT}개)</Notice>}
        <InfoList
          items={[
            ...chars.map((c, i): [string, string] => {
              const sold = result.picks.filter((p) => p.character === named[i].name && p.sold);
              return [c.name || "이름 없음", `${sold.length}개 · ${eok(sold.reduce((s, p) => s + p.value, 0))}`];
            }),
            ["일간 보스 (7회)", eok(daily)],
            ["한 달 어림 (주 × 4.35)", eok((result.income + daily) * (365 / 12 / 7))],
          ]}
        />
        {mine.length > 0 && (
          <div className="flex flex-col">
            {[...mine].sort((a, b) => b.value - a.value).map((p) => (
              <div key={p.boss.key} className={cn("flex items-center gap-inline border-b py-tight text-sm last:border-0", !p.sold && "text-muted-foreground line-through")}>
                <BossBadge difficulty={p.boss.difficulty} />
                <span className="min-w-0 flex-1">{p.boss.name}</span>
                <span className="text-xs text-muted-foreground">{KIND_LABEL[p.boss.kind]} · {p.party}인</span>
                <span className="font-mono tabular-nums">{eok(p.value)}</span>
              </div>
            ))}
          </div>
        )}
        {dropped.some((p) => p.character !== named[at].name) && (
          <p className="text-xs text-muted-foreground">다른 캐릭터에서 빠진 것: {dropped.filter((p) => p.character !== named[at].name).map((p) => `${charName(p.character)} ${p.boss.difficulty} ${p.boss.name}`).join(", ")}</p>
        )}
      </Section>
    </Columns>
  );
}
