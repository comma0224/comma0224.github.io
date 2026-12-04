import { CopyButton } from "./copy-button";

/** 이름 | 값 | 복사 줄들 — 값이 여럿인 결과(시각의 여러 형식, 주소 구성 등) */
export function CopyRows({ rows }: { rows: readonly (readonly [string, string])[] }) {
  return (
    <ul className="flex flex-col divide-y rounded-md border text-sm">
      {rows.map(([k, v]) => (
        <li key={k} className="flex items-center gap-inline px-inline py-tight">
          <span className="w-28 shrink-0 text-muted-foreground">{k}</span>
          <span className="min-w-0 flex-1 font-mono break-all tabular-nums">{v}</span>
          <CopyButton text={v} />
        </li>
      ))}
    </ul>
  );
}
