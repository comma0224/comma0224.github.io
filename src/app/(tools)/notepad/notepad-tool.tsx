"use client";

import { Download, Plus } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/modal";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { download } from "@/lib/download";
import { num } from "@/lib/format";
import { isObject, localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";

interface Note { id: string; title: string; body: string }
interface Saved { notes: Note[]; active: string }
const MAX_NOTES = 50;
const first = (): Saved => ({ notes: [{ id: "1", title: "메모 1", body: "" }], active: "1" });
const isNote = (n: unknown): n is Note => isObject(n) && typeof n.id === "string" && typeof n.title === "string" && typeof n.body === "string";
const store = localValue<Saved>("notepad:notes", first(), (v) =>
  isObject(v) && Array.isArray(v.notes) && v.notes.length > 0 && v.notes.every(isNote) && typeof v.active === "string" ? (v as unknown as Saved) : undefined);

export function NotepadTool() {
  const saved = store.use();
  const [removing, setRemoving] = useState<Note | null>(null);
  const note = saved.notes.find((n) => n.id === saved.active) ?? saved.notes[0];
  // 적는 대로 이 브라우저에 저장한다
  const update = (patch: Partial<Note>) => store.set({ ...saved, notes: saved.notes.map((n) => (n.id === note.id ? { ...n, ...patch } : n)) });
  function add() {
    const id = crypto.randomUUID();
    store.set({ notes: [...saved.notes, { id, title: `메모 ${saved.notes.length + 1}`, body: "" }], active: id });
  }
  function remove(target: Note) {
    const notes = saved.notes.filter((n) => n.id !== target.id);
    store.set(notes.length ? { notes, active: target.id === saved.active ? notes[0].id : saved.active } : first());
  }

  return (
    <Section
      title="메모"
      action={
        <div className="flex gap-tight">
          <Button size="sm" variant="outline" disabled={!note.body} onClick={() => download(note.body, `${note.title.trim() || "메모"}.txt`)}><Download />.txt</Button>
          <Button size="sm" disabled={saved.notes.length >= MAX_NOTES} onClick={add}><Plus />새 메모</Button>
        </div>
      }
    >
      <div role="tablist" aria-label="메모" className="flex flex-wrap gap-tight">
        {saved.notes.map((n) => (
          <span key={n.id} className={cn("flex items-center rounded-md border pl-inline", n.id === note.id && "border-primary-text bg-primary-soft text-primary-text")}>
            <button type="button" role="tab" aria-selected={n.id === note.id} className="max-w-40 truncate py-tight text-sm" onClick={() => store.set({ ...saved, active: n.id })}>
              {n.title.trim() || "제목 없음"}
            </button>
            <RemoveButton label={`${n.title} 지우기`} onClick={() => (n.body ? setRemoving(n) : remove(n))} />
          </span>
        ))}
      </div>
      <Input aria-label="제목" value={note.title} maxLength={40} onChange={(e) => update({ title: e.target.value })} />
      <Textarea aria-label="내용" rows={18} value={note.body} onChange={(e) => update({ body: e.target.value })} />
      <p className="text-xs text-muted-foreground tabular-nums">{num([...note.body].length)}자 · {num(note.body ? note.body.split("\n").length : 0)}줄</p>
      <ConfirmDialog open={!!removing} title="메모 지우기" onConfirm={() => { if (removing) remove(removing); setRemoving(null); }} onClose={() => setRemoving(null)}>
        {removing?.title} 메모를 지워요. 되돌릴 수 없어요
      </ConfirmDialog>
    </Section>
  );
}
