"use client";

import { Download, Pencil, Pin, Plus } from "lucide-react";
import { useState } from "react";
import { FileButton } from "@/components/kit/file-button";
import { Pick } from "@/components/kit/pick";
import { Check, Field } from "@/components/form";
import { Modal, ModalBody, ModalClose, ModalFooter, ModalHeader } from "@/components/modal";
import { RemoveButton } from "@/components/remove-button";
import { SearchInput } from "@/components/search-input";
import { Section } from "@/components/section";
import { EmptyState } from "@/components/status";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { download } from "@/lib/download";
import { byText, ymd } from "@/lib/format";
import { isObject, localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";

interface Bookmark { id: string; url: string; title: string; category: string; pinned: boolean; visits: number; at: number }
type Draft = Pick<Bookmark, "url" | "title" | "category" | "pinned">;
/** 지금 시각 — 누를 때만 부른다 */
const stamp = () => Date.now();
const MAX = 2000;
const SORTS = [{ value: "at", label: "최근 추가" }, { value: "title", label: "이름" }, { value: "visits", label: "많이 연 차례" }] as const;
type Sort = (typeof SORTS)[number]["value"];
const ALL = "all";
const NONE = "-"; // 분류 없음(Pick 은 빈 값을 못 받음)

/** 옛 판(old3)의 cat·tags·note 가 섞여 있어도 쓸 칸만 꺼낸다 */
function readOne(v: unknown): Bookmark | undefined {
  if (!isObject(v) || typeof v.url !== "string" || !safeUrl(v.url)) return undefined;
  return {
    id: typeof v.id === "string" ? v.id : crypto.randomUUID(),
    url: v.url,
    title: typeof v.title === "string" && v.title ? v.title : hostOf(v.url),
    category: typeof v.category === "string" ? v.category : typeof v.cat === "string" ? v.cat : "",
    pinned: v.pinned === true,
    visits: typeof v.visits === "number" ? v.visits : 0,
    at: typeof v.at === "number" ? v.at : typeof v.createdAt === "number" ? v.createdAt : 0,
  };
}
const readList = (v: unknown) => (Array.isArray(v) ? v.map(readOne).filter((b): b is Bookmark => !!b) : undefined);
const store = localValue<Bookmark[]>("bookmark-manager:items", [], readList);

/** http(s) 주소만 — javascript: 같은 것을 링크로 걸지 않게 */
function safeUrl(raw: string) {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
const withScheme = (s: string) => (/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`);
function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const sorters: Record<Sort, (a: Bookmark, b: Bookmark) => number> = {
  at: (a, b) => b.at - a.at,
  title: (a, b) => byText(a.title, b.title),
  visits: (a, b) => b.visits - a.visits || b.at - a.at,
};

function Editor({ initial, categories, onSave, onClose }: { initial: Draft; categories: string[]; onSave: (d: Draft) => void; onClose: () => void }) {
  const [d, setD] = useState(initial);
  const url = safeUrl(withScheme(d.url.trim()));
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (url) onSave({ ...d, url, title: d.title.trim() || hostOf(url), category: d.category.trim() }); }} className="contents">
      <ModalBody className="flex flex-col gap-group">
        <Field label="주소" value={d.url} onChange={(e) => setD({ ...d, url: e.target.value })} placeholder="https://" inputMode="url" required />
        <Field label="이름" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder={url ? hostOf(url) : ""} maxLength={100} />
        <Field label="분류" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} list="bookmark-categories" maxLength={30} />
        <datalist id="bookmark-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <Check checked={d.pinned} onChange={(pinned) => setD({ ...d, pinned })}>위에 고정</Check>
      </ModalBody>
      <ModalFooter>
        <ModalClose render={<Button variant="outline" type="button" />} onClick={onClose}>취소</ModalClose>
        <Button type="submit" disabled={!url}>저장</Button>
      </ModalFooter>
    </form>
  );
}

export function BookmarkTool() {
  const list = store.use();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(ALL);
  const [sort, setSort] = useState<Sort>("at");
  const [editing, setEditing] = useState<{ id: string | null; draft: Draft } | null>(null);

  const categories = [...new Set(list.map((b) => b.category).filter(Boolean))].sort(byText);
  const q = query.trim().toLowerCase();
  const shown = list
    .filter((b) => category === ALL || (category === NONE ? !b.category : b.category === category))
    .filter((b) => !q || `${b.title} ${b.url} ${b.category}`.toLowerCase().includes(q))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || sorters[sort](a, b));

  const save = (next: Bookmark[]) => store.set(next.slice(0, MAX));
  function saveDraft(d: Draft) {
    if (!editing) return;
    if (editing.id) save(list.map((b) => (b.id === editing.id ? { ...b, ...d } : b)));
    else save([{ ...d, id: crypto.randomUUID(), visits: 0, at: stamp() }, ...list]);
    setEditing(null);
  }
  async function importFile(file: File | undefined) {
    if (!file) return;
    let items: Bookmark[] | undefined;
    try {
      items = readList(JSON.parse(await file.text()));
    } catch {}
    if (!items) return toast("북마크 파일이 아니에요..", "danger");
    // 같은 주소는 있던 것을 둔다
    const have = new Set(list.map((b) => b.url));
    const added = items.filter((b) => !have.has(b.url));
    save([...list, ...added.map((b) => ({ ...b, id: crypto.randomUUID() }))]);
    toast(`${added.length}개를 더했어요`);
  }

  return (
    <Section
      title={`북마크 ${list.length}`}
      action={
        <div className="flex gap-tight">
          <FileButton label="가져오기" accept="application/json,.json" onFile={importFile} />
          <Button variant="outline" size="sm" disabled={!list.length} onClick={() => download(JSON.stringify(list, null, 2), `bookmarks-${ymd()}.json`)}><Download />내보내기</Button>
          <Button size="sm" onClick={() => setEditing({ id: null, draft: { url: "", title: "", category: category === ALL || category === NONE ? "" : category, pinned: false } })}><Plus />추가</Button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center gap-inline">
        <SearchInput aria-label="찾기" value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-48 flex-1" />
        <Pick aria-label="분류" value={category} onChange={setCategory} className="w-36"
          options={[{ value: ALL, label: "모든 분류" }, ...categories.map((c) => ({ value: c, label: c })), { value: NONE, label: "분류 없음" }]} />
        <Pick aria-label="정렬" value={sort} options={SORTS} onChange={setSort} className="w-36" />
      </div>
      {shown.length === 0 ? <EmptyState found={list.length > 0} /> : (
        <ul className="grid gap-inline @md:grid-cols-2">
          {shown.map((b) => (
            <li key={b.id} className="flex items-center gap-inline rounded-md border p-inline">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-sm font-semibold text-primary-text uppercase" aria-hidden>
                {hostOf(b.url).charAt(0)}
              </span>
              <a href={b.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 flex-col"
                onClick={() => save(list.map((x) => (x.id === b.id ? { ...x, visits: x.visits + 1 } : x)))}>
                <span className="truncate text-sm font-medium">{b.title}</span>
                <span className="truncate text-xs text-muted-foreground">{b.category ? `${b.category} · ` : ""}{hostOf(b.url)}</span>
              </a>
              <Button variant="ghost" size="icon-sm" aria-label={b.pinned ? "고정 풀기" : "위에 고정"} aria-pressed={b.pinned}
                className={cn(b.pinned && "text-primary-text")} onClick={() => save(list.map((x) => (x.id === b.id ? { ...x, pinned: !x.pinned } : x)))}>
                <Pin />
              </Button>
              <Button variant="ghost" size="icon-sm" aria-label="고치기" onClick={() => setEditing({ id: b.id, draft: { url: b.url, title: b.title, category: b.category, pinned: b.pinned } })}><Pencil /></Button>
              <RemoveButton label="지우기" onClick={() => save(list.filter((x) => x.id !== b.id))} />
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)}>
        <ModalHeader title={editing?.id ? "북마크 고치기" : "북마크 추가"} />
        {editing && <Editor key={editing.id ?? "new"} initial={editing.draft} categories={categories} onSave={saveDraft} onClose={() => setEditing(null)} />}
      </Modal>
    </Section>
  );
}
