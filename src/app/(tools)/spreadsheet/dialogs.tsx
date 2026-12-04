"use client";

import { EllipsisVertical } from "lucide-react";
import { type ReactElement, useEffect, useState } from "react";
import { ConfirmDialog, Modal, ModalBody, ModalClose, ModalFooter, ModalHeader } from "@/components/modal";
import { Spinner, EmptyState } from "@/components/status";
import { TimeAgo } from "@/components/time-ago";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type DocMeta, docs, MAX_DOCS } from "./docs";
import { editText } from "./format";
import { addr, parseAddr, type Sheet } from "./model";

export interface MenuItem {
  label: string;
  danger?: boolean;
  onSelect: () => void;
}

/** 작은 메뉴 — 버튼(trigger) + 항목들 */
export function Menu({ trigger, items }: { trigger: ReactElement; items: MenuItem[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger} />
      <DropdownMenuContent align="end">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} variant={it.danger ? "destructive" : "default"} onClick={it.onSelect}>
            {it.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const moreButton = (label: string) => (
  <Button size="icon-sm" variant="ghost" aria-label={label} title={label}>
    <EllipsisVertical aria-hidden />
  </Button>
);

/** 이름 정하기 창 — 실패(던짐)는 알림으로 하고 창을 둔다 */
export function NameDialog({ open, title, initial, onSubmit, onClose }: {
  open: boolean;
  title: string;
  initial: string;
  onSubmit: (name: string) => unknown;
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} size="sm">
      {open && <NameForm title={title} initial={initial} onSubmit={onSubmit} onClose={onClose} />}
    </Modal>
  );
}

function NameForm({ title, initial, onSubmit, onClose }: { title: string; initial: string; onSubmit: (name: string) => unknown; onClose: () => void }) {
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const v = name.trim();
    if (!v) return;
    setBusy(true);
    try {
      await onSubmit(v);
      onClose();
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <ModalHeader title={title} />
      <ModalBody>
        <Input aria-label="이름" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
      </ModalBody>
      <ModalFooter>
        <ModalClose render={<Button variant="outline" />}>취소</ModalClose>
        <Button type="submit" disabled={busy || !name.trim()}>바꾸기</Button>
      </ModalFooter>
    </form>
  );
}

/** 찾기·바꾸기 — 지금 시트의 입력 글자(수식은 '=' 포함)에서 대소문자 구분 없이. 다음·이전은 활성 칸 뒤·앞부터 */
export function FindDialog({ open, onClose, sheet, active, onGoto, onReplace }: {
  open: boolean;
  onClose: () => void;
  sheet: Sheet;
  active: { r: number; c: number };
  onGoto: (r: number, c: number) => void;
  /** 바꾼 칸 — [주소, 새 글자] */
  onReplace: (changes: [string, string][]) => void;
}) {
  const [find, setFind] = useState("");
  const [replace, setReplace] = useState("");

  const matches = () => {
    const q = find.toLowerCase();
    if (!q) return [];
    return Object.keys(sheet.cells)
      .map((a) => ({ a, p: parseAddr(a)!, text: editText(sheet.cells[a]) }))
      .filter((x) => x.text.toLowerCase().includes(q))
      .sort((x, y) => x.p.r - y.p.r || x.p.c - y.p.c)
      .map((x) => ({ r: x.p.r, c: x.p.c, a: x.a, text: x.text }));
  };
  const count = find ? matches().length : 0;

  function go(dir: 1 | -1) {
    const list = matches();
    if (!list.length) return toast("못 찾았어요..", "warning");
    const after = (x: { r: number; c: number }) => x.r > active.r || (x.r === active.r && x.c > active.c);
    const before = (x: { r: number; c: number }) => x.r < active.r || (x.r === active.r && x.c < active.c);
    const next = dir === 1 ? (list.find(after) ?? list[0]) : ([...list].reverse().find(before) ?? list[list.length - 1]);
    onGoto(next.r, next.c);
  }

  function replaceOne() {
    const a = addr(active.r, active.c);
    const text = editText(sheet.cells[a]);
    const i = text.toLowerCase().indexOf(find.toLowerCase());
    if (!find || i < 0) return go(1);
    onReplace([[a, text.slice(0, i) + replace + text.slice(i + find.length)]]);
    go(1);
  }

  function replaceAll() {
    const list = matches();
    if (!list.length) return toast("못 찾았어요..", "warning");
    const re = new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    onReplace(list.map((m) => [m.a, m.text.replace(re, () => replace)]));
    toast(`${list.length}칸을 바꿨어요.`);
  }

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <ModalHeader title="찾기·바꾸기" />
      <ModalBody className="flex flex-col gap-inline">
        <Input placeholder="찾을 글자" aria-label="찾을 글자" value={find} onChange={(e) => setFind(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.nativeEvent.isComposing && go(e.shiftKey ? -1 : 1)} />
        <Input placeholder="바꿀 글자" aria-label="바꿀 글자" value={replace} onChange={(e) => setReplace(e.target.value)} />
        {find && <p className="text-xs text-muted-foreground">{count ? `${count}칸` : "못 찾았어요.."}</p>}
      </ModalBody>
      <ModalFooter>
        <Button size="sm" variant="outline" onClick={() => go(-1)}>이전</Button>
        <Button size="sm" variant="outline" onClick={() => go(1)}>다음</Button>
        <Button size="sm" variant="outline" onClick={replaceOne}>바꾸기</Button>
        <Button size="sm" onClick={replaceAll}>모두 바꾸기</Button>
      </ModalFooter>
    </Modal>
  );
}

/** 문서 목록 — 누르면 열기, 줄 끝 메뉴로 이름 바꾸기·삭제 */
export function DocsDialog({ open, onClose, currentId, refreshKey, onOpen, onRemoved, onRenamed }: {
  open: boolean;
  onClose: () => void;
  currentId: string | null;
  refreshKey: number;
  onOpen: (id: string) => void;
  onRemoved: (id: string) => void;
  onRenamed: (id: string, name: string) => void;
}) {
  const key = open ? `${refreshKey}` : "";
  const [loaded, setLoaded] = useState<{ key: string; items: DocMeta[] } | null>(null);
  const items = loaded?.key === key ? loaded.items : null;
  const patch = (fn: (list: DocMeta[]) => DocMeta[]) => setLoaded((l) => (l && l.key === key ? { key, items: fn(l.items) } : l));
  const [rename, setRename] = useState<DocMeta | null>(null);
  const [remove, setRemove] = useState<DocMeta | null>(null);

  useEffect(() => {
    if (!key) return;
    let live = true;
    docs.list().then((list) => live && setLoaded({ key, items: list })).catch((e: Error) => live && toast(e.message, "danger"));
    return () => {
      live = false;
    };
  }, [key]);

  return (
    <>
      <Modal open={open} onClose={onClose} size="sm">
        <ModalHeader title={`문서 ${items ? `${items.length}/${MAX_DOCS}` : ""}`} />
        <ModalBody>
          {!items ? (
            <div className="flex min-h-40 items-center justify-center"><Spinner /></div>
          ) : items.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="flex flex-col gap-tight">
              {items.map((d) => (
                <li key={d.id} className={cn("flex h-9 items-center gap-tight rounded-md border pl-inline", d.id === currentId && "border-primary-text")}>
                  <button type="button" className="min-w-0 flex-1 truncate text-left hover:text-primary-text" onClick={() => { onOpen(d.id); onClose(); }}>{d.name}</button>
                  <span className="shrink-0 text-xs text-muted-foreground"><TimeAgo iso={d.updatedAt} /></span>
                  <Menu trigger={moreButton(`${d.name} 메뉴`)} items={[{ label: "이름 바꾸기", onSelect: () => setRename(d) }, { label: "삭제", danger: true, onSelect: () => setRemove(d) }]} />
                </li>
              ))}
            </ul>
          )}
        </ModalBody>
      </Modal>
      <NameDialog open={!!rename} title="문서 이름 바꾸기" initial={rename?.name ?? ""} onClose={() => setRename(null)}
        onSubmit={async (name) => {
          if (!rename) return;
          await docs.rename(rename.id, name);
          patch((list) => list.map((d) => (d.id === rename.id ? { ...d, name } : d)));
          onRenamed(rename.id, name);
        }} />
      <ConfirmDialog open={!!remove} title="문서 삭제" onClose={() => setRemove(null)}
        onConfirm={async () => {
          if (!remove) return;
          await docs.remove(remove.id);
          patch((list) => list.filter((d) => d.id !== remove.id));
          onRemoved(remove.id);
        }}>
        &quot;{remove?.name}&quot; 문서를 지울까요? 되돌릴 수 없어요.
      </ConfirmDialog>
    </>
  );
}
