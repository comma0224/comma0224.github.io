"use client";

import { useEffect, useState } from "react";
import { Check } from "@/components/form";
import { Pick } from "@/components/kit/pick";
import { SimpleTable } from "@/components/kit/simple-table";
import { ConfirmDialog } from "@/components/modal";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatKo } from "@/lib/ko-number";
import { isObject, localValue } from "@/lib/local-value";
import { BOSSES, type BossKind } from "@/lib/maple/bosses";
import { localToday, thursdayOf } from "@/lib/maple/day";

// 메이플 할 일 — 일일 0시·주간 목요일·월간 1일에 체크가 풀린다. 목록은 캐릭터 공용, 보스는 캐릭터마다(보스마다 난이도 하나)

type Cycle = "daily" | "weekly" | "monthly";

interface Task {
  id: string;
  name: string;
  cycle: Cycle;
}

interface Saved {
  chars: string[];
  active: string | null;
  tasks: Task[];
  checks: Record<string, string[]>; // 캐릭터 → 끝낸 할 일 id (보스는 "boss:이름|난이도")
  bosses: Record<string, string[]>; // 캐릭터 → 도는 보스 "이름|난이도"
  resetDay: number; // 마지막으로 맞춘 날 (UTC 자정 날짜값)
  resetWeek: number; // 마지막으로 맞춘 주의 목요일
  resetMonth: number; // 마지막으로 맞춘 달 (연×12+월)
}

const CYCLES: { cycle: Cycle; label: string; reset: string }[] = [
  { cycle: "daily", label: "일일", reset: "매일 0시에 풀려요." },
  { cycle: "weekly", label: "주간", reset: "매주 목요일 0시에 풀려요." },
  { cycle: "monthly", label: "월간", reset: "매월 1일 0시에 풀려요." },
];
const CYCLE_LABEL: Record<Cycle, string> = { daily: "일일", weekly: "주간", monthly: "월간" };

/** 보스 열쇠 → 정보 */
const BOSS_BY_KEY = new Map<string, { name: string; kind: BossKind; price: number }>(
  BOSSES.flatMap((b) => b.levels.map((l) => [`${b.name}|${l.difficulty}`, { name: b.name, ...l }] as [string, { name: string; kind: BossKind; price: number }])),
);
const bossCheckId = (key: string) => `boss:${key}`;
const bossKind = (key: string): BossKind => BOSS_BY_KEY.get(key)?.kind ?? "weekly";

const DEFAULT: Saved = {
  chars: [],
  active: null,
  tasks: [
    { id: "d-arcane", name: "아케인 심볼 일일 퀘스트", cycle: "daily" },
    { id: "d-authentic", name: "어센틱 심볼 일일 퀘스트", cycle: "daily" },
    { id: "d-monpark", name: "몬스터 파크", cycle: "daily" },
    { id: "d-boss", name: "일일 보스", cycle: "daily" },
    { id: "w-boss", name: "주간 보스", cycle: "weekly" },
    { id: "w-symbol", name: "주간 심볼 컨텐츠 (무토 등)", cycle: "weekly" },
    { id: "w-epic", name: "에픽 던전", cycle: "weekly" },
    { id: "w-guild", name: "길드 컨텐츠 (플래그·수로)", cycle: "weekly" },
  ],
  checks: {},
  bosses: {},
  resetDay: 0,
  resetWeek: 0,
  resetMonth: 0,
};

const store = localValue<Saved>("maple-todo:state", DEFAULT, (v) =>
  isObject(v) && Array.isArray(v.chars) && Array.isArray(v.tasks) && isObject(v.checks) ? { ...DEFAULT, ...(v as Partial<Saved>) } : undefined,
);

// 날·주·달이 바뀌었으면 그 주기의 체크를 풂
function resetIfNeeded(prev: Saved, now: number): Saved {
  const day = localToday(now);
  const week = thursdayOf(day);
  const d = new Date(now);
  const month = d.getFullYear() * 12 + d.getMonth();
  if (prev.resetDay === day && prev.resetWeek === week && prev.resetMonth === month) return prev;
  const expired = (cycle: Cycle) =>
    (cycle === "daily" && prev.resetDay !== day) || (cycle === "weekly" && prev.resetWeek !== week) || (cycle === "monthly" && prev.resetMonth !== month);
  const clear = (id: string) => {
    if (id.startsWith("boss:")) return expired(bossKind(id.slice(5)));
    const t = prev.tasks.find((x) => x.id === id);
    return t ? expired(t.cycle) : false;
  };
  const checks = Object.fromEntries(Object.entries(prev.checks).map(([c, ids]) => [c, ids.filter((id) => !clear(id))]));
  return { ...prev, checks, resetDay: day, resetWeek: week, resetMonth: month };
}


export function TodoTool() {
  const s = store.use();
  const [charName, setCharName] = useState("");
  const [taskName, setTaskName] = useState("");
  const [taskCycle, setTaskCycle] = useState<Cycle>("daily");
  const [confirm, setConfirm] = useState<"char" | "tasks" | null>(null);

  // 연 뒤 1분마다 날·주가 바뀌었는지 확인(화면을 켜 둔 채 0시를 넘겨도 풀림)
  useEffect(() => {
    const check = () => {
      const prev = store.get();
      const next = resetIfNeeded(prev, Date.now());
      if (next !== prev) store.set(next);
    };
    check();
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, []);

  const update = (next: Partial<Saved>) => store.set({ ...store.get(), ...next });

  const active = s.active && s.chars.includes(s.active) ? s.active : (s.chars[0] ?? null);
  const done = new Set(active ? (s.checks[active] ?? []) : []);
  const countOf = (c: string) => (s.checks[c] ?? []).filter((id) => s.tasks.some((t) => t.id === id) || (id.startsWith("boss:") && (s.bosses[c] ?? []).includes(id.slice(5)))).length;
  const totalOf = (c: string) => s.tasks.length + (s.bosses[c] ?? []).length;
  const myBosses = active ? (s.bosses[active] ?? []).filter((k) => BOSS_BY_KEY.has(k)) : [];

  function addChar() {
    const n = charName.trim();
    if (!n) return toast("캐릭터 이름을 넣어 주세요", "warning");
    if (s.chars.includes(n)) return toast("이미 있는 캐릭터예요..", "warning");
    update({ chars: [...s.chars, n], active: n });
    setCharName("");
  }

  function removeChar(c: string) {
    const checks = { ...s.checks };
    delete checks[c];
    const bosses = { ...s.bosses };
    delete bosses[c];
    update({ chars: s.chars.filter((x) => x !== c), checks, bosses, active: null });
  }

  /** 이 캐릭터가 도는 보스 (보스마다 난이도 하나) */
  function setBoss(name: string, difficulty: string) {
    if (!active) return;
    const list = (s.bosses[active] ?? []).filter((k) => !k.startsWith(`${name}|`));
    update({ bosses: { ...s.bosses, [active]: difficulty ? [...list, `${name}|${difficulty}`] : list } });
  }

  function toggle(id: string, checked: boolean) {
    if (!active) return;
    const ids = (s.checks[active] ?? []).filter((x) => x !== id);
    update({ checks: { ...s.checks, [active]: checked ? [...ids, id] : ids } });
  }

  function addTask() {
    const n = taskName.trim();
    if (!n) return toast("할 일 이름을 넣어 주세요", "warning");
    update({ tasks: [...s.tasks, { id: crypto.randomUUID(), name: n, cycle: taskCycle }] });
    setTaskName("");
  }

  return (
    <>
      <Section title="캐릭터" action={active && <Button size="sm" variant="ghost" onClick={() => setConfirm("char")}>캐릭터 지우기</Button>}>
        {s.chars.length > 0 && (
          <div className="flex flex-wrap items-center gap-inline">
            {s.chars.map((c) => (
              <Button key={c} size="sm" variant="outline" aria-pressed={c === active} onClick={() => update({ active: c })} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text">
                {c} <span className="font-mono text-xs tabular-nums">{countOf(c)}/{totalOf(c)}</span>
              </Button>
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-inline"
          onSubmit={(e) => {
            e.preventDefault();
            addChar();
          }}
        >
          <Input aria-label="캐릭터 이름" maxLength={12} placeholder="캐릭터 이름" value={charName} onChange={(e) => setCharName(e.target.value)} className="h-8 w-40 min-w-0 flex-1 @md:flex-none" />
          <Button size="sm" variant={s.chars.length ? "outline" : "default"} type="submit">
            캐릭터 추가
          </Button>
        </form>
      </Section>

      <Section title={active ? `${active}의 할 일` : "할 일"}>
        {!active ? (
          <EmptyState title="캐릭터를 추가해 주세요" />
        ) : (
          <div className="grid gap-group @xl:grid-cols-3">
            {CYCLES.map(({ cycle, label, reset }) => {
              const list = s.tasks.filter((t) => t.cycle === cycle);
              return (
                <div key={cycle} className="flex flex-col gap-inline">
                  <div className="flex flex-col gap-tight">
                    <h3 className="text-sm font-medium">
                      {label} <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">{list.filter((t) => done.has(t.id)).length}/{list.length}</span>
                    </h3>
                    <p className="text-xs text-muted-foreground">{reset}</p>
                  </div>
                  {list.length ? (
                    list.map((t) => <Check key={t.id} checked={done.has(t.id)} onChange={(v) => toggle(t.id, v)}>{t.name}</Check>)
                  ) : (
                    <p className="text-sm text-muted-foreground">비어 있어요..</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>

      {active && (
        <BossSection
          bosses={myBosses}
          done={done}
          onToggle={(key, checked) => toggle(bossCheckId(key), checked)}
          onPick={setBoss}
        />
      )}

      {s.chars.length > 1 && (
        <Section title="전체 현황">
          <SimpleTable
            head={["캐릭터", ...CYCLES.map((c) => c.label), "보스"]}
            tone={(i) => (s.chars[i] === active ? "primary" : undefined)}
            rows={s.chars.map((c) => {
              const ids = new Set(s.checks[c] ?? []);
              const bosses = (s.bosses[c] ?? []).filter((k) => BOSS_BY_KEY.has(k));
              return [
                <button key="c" type="button" className="cursor-pointer hover:underline" onClick={() => update({ active: c })}>{c}</button>,
                ...CYCLES.map(({ cycle }) => {
                  const list = s.tasks.filter((t) => t.cycle === cycle);
                  return `${list.filter((t) => ids.has(t.id)).length}/${list.length}`;
                }),
                bosses.length ? `${bosses.filter((k) => ids.has(bossCheckId(k))).length}/${bosses.length}` : "-",
              ];
            })}
          />
        </Section>
      )}

      <Section title="할 일 목록 편집" action={<Button size="sm" variant="ghost" onClick={() => setConfirm("tasks")}>기본 목록으로</Button>}>
        <ul className="flex flex-col">
          {s.tasks.map((t) => (
            <li key={t.id} className="flex items-center gap-inline border-t py-tight first:border-t-0">
              <span className="w-10 shrink-0 text-xs text-muted-foreground">{CYCLE_LABEL[t.cycle]}</span>
              <span className="min-w-0 flex-1 text-sm break-keep">{t.name}</span>
              <RemoveButton label={`${t.name} 지우기`} onClick={() => update({ tasks: s.tasks.filter((x) => x.id !== t.id) })} />
            </li>
          ))}
        </ul>
        <form
          className="flex flex-wrap items-center gap-inline"
          onSubmit={(e) => {
            e.preventDefault();
            addTask();
          }}
        >
          <Pick aria-label="주기" className="w-20" options={CYCLES.map((c) => ({ value: c.cycle, label: c.label }))} value={taskCycle} onChange={setTaskCycle} />
          <Input aria-label="새 할 일" maxLength={30} placeholder="새 할 일" value={taskName} onChange={(e) => setTaskName(e.target.value)} className="h-8 w-48 min-w-0 flex-1 @md:flex-none" />
          <Button size="sm" variant="outline" type="submit">
            추가
          </Button>
        </form>
      </Section>


      {/* 체크·보스·직접 넣은 할 일이 사라지는 동작은 한 번 묻기 */}
      <ConfirmDialog
        open={confirm === "char" && !!active}
        title="캐릭터 지우기"
        onConfirm={() => {
          if (active) removeChar(active);
          setConfirm(null);
        }}
        onClose={() => setConfirm(null)}
      >
        {active}의 체크와 보스 목록이 함께 지워져요.
      </ConfirmDialog>
      <ConfirmDialog
        open={confirm === "tasks"}
        title="할 일 목록 되돌리기"
        confirmLabel="되돌리기"
        onConfirm={() => {
          update({ tasks: DEFAULT.tasks });
          setConfirm(null);
        }}
        onClose={() => setConfirm(null)}
      >
        직접 넣은 할 일이 지워지고 기본 목록으로 돌아가요.
      </ConfirmDialog>
    </>
  );
}

const KIND_LABEL: Record<BossKind, string> = { daily: "일간", weekly: "주간", monthly: "월간" };
const NONE = "none";

function BossSection({ bosses, done, onToggle, onPick }: {
  bosses: string[];
  done: Set<string>;
  onToggle: (key: string, checked: boolean) => void;
  onPick: (name: string, difficulty: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const weekly = bosses.filter((k) => bossKind(k) === "weekly");
  const doneWeekly = weekly.filter((k) => done.has(bossCheckId(k)));
  const sum = (keys: string[]) => keys.reduce((s, k) => s + (BOSS_BY_KEY.get(k)?.price ?? 0), 0);
  return (
    <Section title="보스" action={<Button size="sm" variant="outline" onClick={() => setEditing(!editing)}>{editing ? "고르기 끝" : "보스 고르기"}</Button>}>
      {editing ? (
        <div className="grid gap-x-group gap-y-inline @md:grid-cols-2 @4xl:grid-cols-3">
          {BOSSES.map((b) => {
            const picked = bosses.find((k) => k.startsWith(`${b.name}|`))?.split("|")[1] ?? NONE;
            return (
              <div key={b.name} className="flex items-center gap-inline text-sm">
                <span className="min-w-0 flex-1 break-keep">{b.name}</span>
                <Pick
                  aria-label={`${b.name} 난이도`}
                  className="w-32"
                  options={[{ value: NONE, label: "안 함" }, ...b.levels.map((l) => ({ value: l.difficulty, label: `${l.difficulty} (${KIND_LABEL[l.kind]})` }))]}
                  value={picked}
                  onChange={(v) => onPick(b.name, v === NONE ? "" : v)}
                />
              </div>
            );
          })}
        </div>
      ) : bosses.length === 0 ? (
        <EmptyState title="이 캐릭터가 도는 보스를 골라 주세요" />
      ) : (
        <>
          <div className="grid gap-group @xl:grid-cols-3">
            {(["daily", "weekly", "monthly"] as BossKind[]).map((kind) => {
              const list = bosses.filter((k) => bossKind(k) === kind);
              if (!list.length) return null;
              return (
                <div key={kind} className="flex flex-col gap-inline">
                  <h3 className="text-sm font-medium">
                    {KIND_LABEL[kind]} <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">{list.filter((k) => done.has(bossCheckId(k))).length}/{list.length}</span>
                  </h3>
                  {list.map((k) => (
                    <Check key={k} checked={done.has(bossCheckId(k))} onChange={(v) => onToggle(k, v)}>{k.replace("|", " ")}</Check>
                  ))}
                </div>
              );
            })}
          </div>
          {weekly.length > 0 && (
            <p className="text-sm">
              이번 주 결정석 <span className="font-mono font-semibold tabular-nums">{formatKo(sum(doneWeekly))}</span>
              <span className="text-muted-foreground"> / {formatKo(sum(weekly))} 메소{weekly.length > 12 && " · 캐릭터당 주간 결정석은 12개까지 팔 수 있어요"}</span>
            </p>
          )}
        </>
      )}
    </Section>
  );
}
