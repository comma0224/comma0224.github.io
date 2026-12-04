"use client";

import { useState } from "react";
import { Section } from "@/components/section";
import { toast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { num } from "@/lib/format";
import { isRaw } from "./json";

const MAX_CHILDREN = 200; // 한 단계에 그리는 최대 항목 — 큰 배열에도 화면이 멈추지 않게
const IDENT = /^[A-Za-z_$][\w$]*$/;
const childPath = (path: string, key: string | number) => (typeof key === "number" ? `${path}[${key}]` : IDENT.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`);

function Leaf({ value }: { value: unknown }) {
  if (typeof value === "string") return <span className="break-all">{JSON.stringify(value)}</span>;
  return <span className="text-primary-text">{isRaw(value) ? value.rawJSON : String(value)}</span>;
}

/** 키 — 누르면 그 값의 경로($.a.b[0])를 복사 */
function KeyLabel({ name, path }: { name: string | number; path: string }) {
  return (
    <button
      type="button"
      className="text-muted-foreground hover:text-primary-text hover:underline"
      title={path}
      onClick={() => void navigator.clipboard.writeText(path).then(() => toast(`${path} 를 복사했어요`), () => toast("복사하지 못했어요..", "danger"))}
    >
      {typeof name === "number" ? name : JSON.stringify(name)}
    </button>
  );
}

function Node({ name, value, path, depth, open }: { name?: string | number; value: unknown; path: string; depth: number; open: boolean }) {
  const label = name !== undefined && (
    <>
      <KeyLabel name={name} path={path} />
      <span className="text-muted-foreground">: </span>
    </>
  );
  if (value === null || typeof value !== "object" || isRaw(value)) {
    return (
      <li className="pl-group">
        {label}
        <Leaf value={value} />
      </li>
    );
  }
  const arr = Array.isArray(value);
  const entries: [string | number, unknown][] = arr ? value.map((v, i) => [i, v]) : Object.entries(value);
  return (
    <li className="pl-group">
      <details open={open || depth < 2}>
        <summary className="cursor-pointer select-none">
          {label}
          <span className="text-muted-foreground">{arr ? `[ ${num(entries.length)}개 ]` : `{ 키 ${num(entries.length)}개 }`}</span>
        </summary>
        <ul>
          {entries.slice(0, MAX_CHILDREN).map(([k, child]) => (
            <Node key={k} name={k} value={child} path={childPath(path, k)} depth={depth + 1} open={open} />
          ))}
          {entries.length > MAX_CHILDREN && <li className="pl-group text-muted-foreground">… {num(entries.length - MAX_CHILDREN)}개 더</li>}
        </ul>
      </details>
    </li>
  );
}

/** 트리 — 접고 펴기, 키를 누르면 경로 복사 */
export function JsonTree({ value }: { value: unknown }) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0); // 모두 펴기·접기 때 다시 그려 details 상태를 처음으로
  const expand = (v: boolean) => {
    setOpen(v);
    setRound((r) => r + 1);
  };
  return (
    <Section
      title="트리"
      action={
        <div className="flex gap-tight">
          <Button size="sm" variant="ghost" onClick={() => expand(true)}>모두 펴기</Button>
          <Button size="sm" variant="ghost" onClick={() => expand(false)}>접기</Button>
        </div>
      }
    >
      <ul key={round} className="max-h-[480px] overflow-auto rounded-md border py-inline pr-group font-mono text-xs leading-5">
        <Node value={value} path="$" depth={0} open={open} />
      </ul>
    </Section>
  );
}
