"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Pick } from "@/components/kit/pick";
import { Segmented } from "@/components/kit/segmented";
import { DateField } from "@/components/date-time";
import { ProgressBar } from "@/components/progress";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { byIso, ymd } from "@/lib/format";
import { isObject, localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";

type Priority = "high" | "medium" | "low";
interface Todo { id: string; text: string; done: boolean; priority: Priority; due: string; at: number }
const PRIORITIES = [{ value: "high", label: "높음" }, { value: "medium", label: "보통" }, { value: "low", label: "낮음" }] as const;
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
const FILTERS = [{ value: "all", label: "전체" }, { value: "active", label: "할 일" }, { value: "done", label: "끝남" }] as const;
const SORTS = [{ value: "at", label: "추가한 차례" }, { value: "due", label: "마감 가까운 차례" }, { value: "priority", label: "중요한 차례" }] as const;
type Filter = (typeof FILTERS)[number]["value"];
type Sort = (typeof SORTS)[number]["value"];
/** 지금 시각 — 누를 때만 부른다 */
const stamp = () => Date.now();
const MAX = 500;

const isTodo = (t: unknown): t is Todo =>
  isObject(t) && typeof t.id === "string" && typeof t.text === "string" && typeof t.done === "boolean" && typeof t.due === "string" && typeof t.at === "number" && (t.priority === "high" || t.priority === "medium" || t.priority === "low");
const store = localValue<Todo[]>("todo-list:items", [], (v) => (Array.isArray(v) ? v.filter(isTodo) : undefined));

const order: Record<Sort, (a: Todo, b: Todo) => number> = {
  at: (a, b) => b.at - a.at,
  due: (a, b) => (a.due && b.due ? byIso(a.due, b.due) : a.due ? -1 : b.due ? 1 : b.at - a.at),
  priority: (a, b) => RANK[a.priority] - RANK[b.priority] || b.at - a.at,
};

export function TodoTool() {
  const todos = store.use();
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [due, setDue] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("at");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);

  const save = (next: Todo[]) => store.set(next);
  const change = (id: string, patch: Partial<Todo>) => save(todos.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  function add() {
    const value = text.trim();
    if (!value) return;
    save([{ id: crypto.randomUUID(), text: value, done: false, priority, due, at: stamp() }, ...todos].slice(0, MAX));
    setText("");
    setDue("");
  }
  function commitEdit() {
    if (editing && editing.text.trim()) change(editing.id, { text: editing.text.trim() });
    setEditing(null);
  }

  const done = todos.filter((t) => t.done).length;
  const today = ymd();
  const shown = todos.filter((t) => filter === "all" || (filter === "done") === t.done).sort(order[sort]);

  return (
    <div className="flex flex-col gap-section">
      <Section title="새 할 일">
        <form className="flex flex-col gap-inline" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="할 일" aria-label="할 일" maxLength={200} />
          <div className="flex flex-wrap items-end gap-inline">
            <Segmented label="중요도" value={priority} options={PRIORITIES} onChange={setPriority} />
            <div className="w-40"><DateField label="마감일" value={due} onChange={setDue} /></div>
            <Button type="submit" disabled={!text.trim()}><Plus />추가</Button>
          </div>
        </form>
      </Section>
      <Section
        title={`할 일 ${done} / ${todos.length}`}
        action={done > 0 && <Button variant="outline" size="sm" onClick={() => save(todos.filter((t) => !t.done))}>끝난 것 지우기</Button>}
      >
        {todos.length > 0 && <ProgressBar value={done / todos.length} label="끝낸 비율" />}
        <div className="flex flex-wrap items-center gap-inline">
          <Segmented label="보기" value={filter} options={FILTERS} onChange={setFilter} />
          <Pick aria-label="정렬" value={sort} options={SORTS} onChange={setSort} className="w-44" />
        </div>
        {shown.length === 0 ? <EmptyState found={todos.length > 0} /> : (
          <ul className="flex flex-col divide-y">
            {shown.map((t) => (
              <li key={t.id} className="flex items-center gap-inline py-2">
                <Checkbox checked={t.done} onCheckedChange={(v) => change(t.id, { done: v === true })} aria-label={t.text} />
                <span className={cn("size-2 shrink-0 rounded-full", t.priority === "high" ? "bg-danger" : t.priority === "medium" ? "bg-warning" : "bg-border")} aria-label={`중요도 ${PRIORITIES.find((p) => p.value === t.priority)?.label}`} />
                {editing?.id === t.id ? (
                  <Input autoFocus value={editing.text} onChange={(e) => setEditing({ id: t.id, text: e.target.value })} onBlur={commitEdit}
                    onKeyDown={(e) => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setEditing(null); }} aria-label="할 일 고치기" className="h-8 flex-1" />
                ) : (
                  <button type="button" className={cn("min-w-0 flex-1 text-left text-sm break-all", t.done && "text-muted-foreground line-through")} onClick={() => setEditing({ id: t.id, text: t.text })}>
                    {t.text}
                  </button>
                )}
                {t.due && (
                  <span className={cn("shrink-0 text-xs tabular-nums", !t.done && t.due < today ? "text-danger" : !t.done && t.due === today ? "text-warning" : "text-muted-foreground")}>
                    {t.due.slice(5).replace("-", ".")}
                  </span>
                )}
                <RemoveButton label="지우기" onClick={() => save(todos.filter((x) => x.id !== t.id))} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
