import { Range } from "@/components/range";

/** 이름표 + 밀대 + 값 한 줄 — 모양을 고르는 칸들이 같이 쓴다 */
export function SliderRow({ label, value, min, max, step = 1, unit = "", onChange, format }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v: number) => void; format?: (v: number) => string;
}) {
  return (
    <label className="flex items-center gap-inline text-sm">
      <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
      <Range min={min} max={max} step={step} value={value} className="min-w-0 flex-1" onChange={(e) => onChange(Number(e.target.value))} />
      <span className="w-16 shrink-0 text-right font-mono text-xs tabular-nums">{format ? format(value) : `${value}${unit}`}</span>
    </label>
  );
}
