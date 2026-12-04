import { num } from "@/lib/format";

/** 숫자 표(상환표·기간별 금액) — 오른쪽 정렬·고정폭, 첫 칸은 회색 이름(회차·기간), 숫자는 반올림해 쉼표. 길면 안에서 굴린다 */
export function NumTable({ head, rows }: { head: readonly string[]; rows: readonly (readonly [string | number, ...number[]])[] }) {
  return (
    <div className="max-h-96 overflow-auto rounded-md border">
      <table className="w-full text-right font-mono text-sm whitespace-nowrap tabular-nums">
        <thead className="sticky top-0 bg-background font-sans text-muted-foreground">
          <tr className="border-b">{head.map((h) => <th key={h} className="px-inline py-tight font-normal">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([name, ...values]) => (
            <tr key={name} className="border-b last:border-0">
              <td className="px-inline py-tight text-muted-foreground">{name}</td>
              {values.map((v, i) => <td key={i} className="px-inline py-tight">{num(Math.round(v))}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
