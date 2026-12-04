// 문서 보관 — 이 브라우저의 IndexedDB 'spreadsheet'(로그인이 없어 서버 보관은 없다). 내용은 Workbook JSON 글
import { byIso } from "@/lib/format";
import type { Workbook } from "./model";

export interface DocMeta {
  id: string;
  name: string;
  updatedAt: string;
}

interface DocRecord extends DocMeta {
  content: string;
}

export const MAX_DOCS = 20;
const MAX_CONTENT = 2 * 1024 * 1024;

let dbp: Promise<IDBDatabase> | null = null;
function db() {
  dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open("spreadsheet", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("docs", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbp = null;
      reject(new Error("브라우저 저장소를 열지 못했어요.."));
    };
  });
  return dbp;
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const req = fn(d.transaction("docs", mode).objectStore("docs"));
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(new Error("저장하지 못했어요.."));
  });
}

const serialize = (wb: Workbook) => {
  const s = JSON.stringify(wb);
  if (s.length > MAX_CONTENT) throw new Error("문서가 너무 커서 저장하지 못했어요..");
  return s;
};
const now = () => new Date().toISOString();
const meta = ({ id, name, updatedAt }: DocMeta): DocMeta => ({ id, name, updatedAt });

async function get(id: string) {
  const r = await run<DocRecord | undefined>("readonly", (s) => s.get(id));
  if (!r) throw new Error("문서를 못 찾았어요..");
  return r;
}

export const docs = {
  async list() {
    const all = await run<DocRecord[]>("readonly", (s) => s.getAll());
    return all.map(meta).sort((a, b) => byIso(b.updatedAt, a.updatedAt));
  },
  async load(id: string) {
    const r = await get(id);
    return { meta: meta(r), workbook: JSON.parse(r.content) as Workbook };
  },
  async create(name: string, workbook: Workbook) {
    if ((await run<number>("readonly", (s) => s.count())) >= MAX_DOCS) throw new Error(`문서는 ${MAX_DOCS}개까지예요.. 안 쓰는 문서를 지워 주세요`);
    const record: DocRecord = { id: crypto.randomUUID(), name, updatedAt: now(), content: serialize(workbook) };
    await run("readwrite", (s) => s.add(record));
    return meta(record);
  },
  async save(id: string, workbook: Workbook) {
    const next = { ...(await get(id)), content: serialize(workbook), updatedAt: now() };
    await run("readwrite", (s) => s.put(next));
    return meta(next);
  },
  async rename(id: string, name: string) {
    const next = { ...(await get(id)), name, updatedAt: now() };
    await run("readwrite", (s) => s.put(next));
  },
  remove: (id: string) => run<undefined>("readwrite", (s) => s.delete(id)),
};
