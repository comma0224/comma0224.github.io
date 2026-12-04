import type { ReactNode } from "react";

/** 이름 | 값 목록(복사 없이 읽기만) — 빈 값(undefined·"")은 줄째 뺀다 */
export function InfoList({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-group gap-y-inline text-sm">
      {items.filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="whitespace-nowrap text-muted-foreground">{k}</dt>
          <dd className="min-w-0 break-all">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
