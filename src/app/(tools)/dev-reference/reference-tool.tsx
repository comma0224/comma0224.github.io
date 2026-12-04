"use client";

import { Fragment, type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { Pick } from "@/components/kit/pick";
import { SearchInput } from "@/components/search-input";
import { EmptyState, LoadError, Spinner } from "@/components/status";
import { cn } from "@/lib/utils";
import { CATS, type Topic, TOPICS } from "./topics";

// 개발 참고서 — 주제 85개(옛 사이트의 참고 화면을 검토해 고친 것)를 한 도구에. 본문은 고를 때만 받아 화면을 닫을 때까지 둔다
// 고른 주제는 주소 ?t=<slug> 에 남겨 북마크·공유가 되게

type Block =
  | { t: "table"; head: string[]; rows: string[][] }
  | { t: "h" | "s" | "p" | "li" | "code"; x: string }
  | { t: "step"; x: string; n: string };

const cache = new Map<string, Block[]>();
const BY_SLUG = new Map(TOPICS.map((t) => [t.slug, t]));
const noop = () => () => {};
const readUrl = () => {
  const t = new URLSearchParams(window.location.search).get("t");
  return t && BY_SLUG.has(t) ? t : null;
};
const OPTIONS = TOPICS.map((t) => ({ value: t.slug, label: `${t.cat} · ${t.name}` }));

/** `코드` 는 글자 속 코드, ```…``` 는 코드 덩이, 줄바꿈은 그대로 */
function Inline({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/);
  return parts.map((p, i) => (i % 2 ? <code key={i} className="rounded-sm bg-muted px-tight font-mono text-xs break-all">{p}</code> : <Fragment key={i}>{p}</Fragment>));
}

function Rich({ text }: { text: string }) {
  const parts = text.split(/```\n?([\s\S]*?)\n?```/);
  return parts.map((p, i) =>
    i % 2 ? (
      <pre key={i} className="my-tight overflow-x-auto rounded-md bg-muted p-inline font-mono text-xs whitespace-pre">{p}</pre>
    ) : (
      p.split("\n").filter((l) => l.trim()).map((l, j) => <span key={`${i}-${j}`} className="block"><Inline text={l} /></span>)
    ),
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-md border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-left text-muted-foreground">
          <tr>{head.map((h) => <th key={h} scope="col" className="px-inline py-tight font-medium whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) =>
            r.length === 1 ? (
              <tr key={i} className="border-t bg-tint-soft">
                <th scope="colgroup" colSpan={head.length} className="px-inline py-tight text-left font-semibold"><Rich text={r[0]} /></th>
              </tr>
            ) : (
              <tr key={i} className="border-t align-top">
                {r.map((c, j) => (
                  <td key={j} className={cn("px-inline py-tight break-keep", j === 0 && "font-medium", c.includes("```") ? "min-w-56" : "min-w-28")}>
                    <Rich text={c} />
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </div>
  );
}

const has = (s: string, q: string) => s.toLowerCase().includes(q);

/** 찾기 — 표는 맞는 줄만(묶음 줄은 그 아래 맞는 줄이 있을 때), 나머지는 맞는 덩이만 */
function filterBlocks(blocks: Block[], q: string): Block[] {
  if (!q) return blocks;
  const out: Block[] = [];
  for (const b of blocks) {
    if (b.t !== "table") {
      if (b.t !== "h" && has(b.x, q)) out.push(b);
      continue;
    }
    const rows: string[][] = [];
    let group: string[] | null = null;
    for (const r of b.rows) {
      if (r.length === 1) { group = r; continue; }
      if (r.some((c) => has(c, q))) {
        if (group) { rows.push(group); group = null; }
        rows.push(r);
      }
    }
    if (rows.length) out.push({ ...b, rows });
  }
  return out;
}

function Blocks({ blocks }: { blocks: Block[] }) {
  const out: ReactNode[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === "li") {
      const items: string[] = [];
      while (i < blocks.length && blocks[i].t === "li") items.push((blocks[i++] as { x: string }).x);
      i--;
      out.push(<ul key={i} className="flex list-disc flex-col gap-tight pl-group text-sm">{items.map((x, j) => <li key={j}><Rich text={x} /></li>)}</ul>);
    } else if (b.t === "table") out.push(<Table key={i} head={b.head} rows={b.rows} />);
    else if (b.t === "h") out.push(<h3 key={i} className="mt-inline text-base font-semibold">{b.x}</h3>);
    else if (b.t === "s") out.push(<h4 key={i} className="text-sm font-semibold"><Inline text={b.x} /></h4>);
    else if (b.t === "code") out.push(<pre key={i} className="overflow-x-auto rounded-md bg-muted p-inline font-mono text-xs whitespace-pre">{b.x}</pre>);
    else if (b.t === "step") out.push(<p key={i} className="flex gap-inline text-sm"><span className="font-semibold text-primary-text tabular-nums">{b.n}</span><span><Rich text={b.x} /></span></p>);
    else out.push(<div key={i} className="text-sm break-keep"><Rich text={b.x} /></div>);
  }
  return <div className="flex flex-col gap-inline">{out}</div>;
}

function TopicList({ slug, onPick }: { slug: string; onPick: (s: string) => void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = q ? TOPICS.filter((t) => has(t.name, q) || has(t.slug, q) || has(t.cat, q)) : TOPICS;
  return (
    <nav aria-label="주제" className="flex flex-col gap-inline">
      <SearchInput aria-label="주제 찾기" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="spring · sql · git" />
      {!shown.length && <EmptyState found />}
      {CATS.map((cat) => {
        const list = shown.filter((t) => t.cat === cat);
        if (!list.length) return null;
        return (
          <div key={cat} className="flex flex-col">
            <span className="px-inline py-tight text-xs font-medium text-muted-foreground">{cat}</span>
            {list.map((t) => (
              <button
                key={t.slug}
                type="button"
                aria-current={t.slug === slug ? "page" : undefined}
                className="cursor-pointer rounded-md px-inline py-tight text-left text-sm hover:bg-muted aria-[current=page]:bg-primary-soft aria-[current=page]:font-medium aria-[current=page]:text-primary-text"
                onClick={() => onPick(t.slug)}
              >
                {t.name}
              </button>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

function TopicView({ topic }: { topic: Topic }) {
  const [blocks, setBlocks] = useState<Block[] | null>(() => cache.get(topic.slug) ?? null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (cache.has(topic.slug)) return;
    let live = true;
    fetch(`/dev-reference/${topic.slug}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { blocks: Block[] }) => {
        cache.set(topic.slug, d.blocks);
        if (live) setBlocks(d.blocks);
      })
      .catch(() => { if (live) setError(true); });
    return () => { live = false; };
  }, [topic.slug, retry]);

  const q = query.trim().toLowerCase();
  const shown = blocks ? filterBlocks(blocks, q) : null;
  return (
    <article className="flex min-w-0 flex-col gap-group">
      <div className="flex flex-wrap items-center gap-inline">
        <h2 className="mr-auto text-lg font-semibold">{topic.name}</h2>
        <SearchInput aria-label="이 주제에서 찾기" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full md:w-64" />
      </div>
      {error ? (
        <LoadError error="불러오지 못했어요.." onRetry={() => { setError(false); setRetry((n) => n + 1); }} />
      ) : !shown ? (
        <div className="flex justify-center py-section"><Spinner /></div>
      ) : shown.length ? (
        <Blocks blocks={shown} />
      ) : (
        <EmptyState found />
      )}
    </article>
  );
}

export function ReferenceTool() {
  // 주소의 ?t= 로 시작 주제(정적 화면이라 미리 그린 HTML 은 첫 주제, 브라우저에서 주소를 읽는다)
  const fromUrl = useSyncExternalStore(noop, readUrl, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const slug = picked ?? fromUrl ?? TOPICS[0].slug;

  const pick = (s: string) => {
    setPicked(s);
    const url = new URL(window.location.href);
    url.searchParams.set("t", s);
    window.history.replaceState(null, "", url);
    window.scrollTo({ top: 0 });
  };
  const topic = BY_SLUG.get(slug) ?? TOPICS[0];

  return (
    <div className="grid grid-cols-1 gap-section md:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="md:hidden">
        <Pick aria-label="주제" value={slug} options={OPTIONS} onChange={pick} className="w-full" />
      </div>
      <aside className="hidden md:block">
        <div className="sticky top-group max-h-[calc(100dvh-6rem)] overflow-y-auto pr-tight">
          <TopicList slug={slug} onPick={pick} />
        </div>
      </aside>
      <TopicView key={topic.slug} topic={topic} />
    </div>
  );
}
