"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Check } from "@/components/form";
import { Columns } from "@/components/kit/columns";
import { CopyButton } from "@/components/kit/copy-button";
import { Segmented } from "@/components/kit/segmented";
import { SliderRow } from "@/components/kit/slider-row";
import { Range } from "@/components/range";
import { RemoveButton } from "@/components/remove-button";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";

type Mode = "gradient" | "shadow";
type GradientType = "linear" | "radial";
interface Stop { id: number; color: string; at: number }
interface Shadow { x: number; y: number; blur: number; spread: number; color: string; opacity: number; inset: boolean }

const MODES = [{ value: "gradient", label: "그라디언트" }, { value: "shadow", label: "그림자" }] as const;
const TYPES = [{ value: "linear", label: "선형" }, { value: "radial", label: "원형" }] as const;
const MAX_STOPS = 5;

const hexToRgba = (hex: string, opacity: number) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${+(opacity / 100).toFixed(2)})`;
};

let nextId = 3;

export function CssTool() {
  const [mode, setMode] = useState<Mode>("gradient");
  const [type, setType] = useState<GradientType>("linear");
  const [angle, setAngle] = useState(135);
  const [stops, setStops] = useState<Stop[]>([{ id: 1, color: "#7c5bef", at: 0 }, { id: 2, color: "#2f7bad", at: 100 }]);
  const [shadow, setShadow] = useState<Shadow>({ x: 0, y: 4, blur: 12, spread: 0, color: "#111827", opacity: 15, inset: false });

  const stopText = [...stops].sort((a, b) => a.at - b.at).map((s) => `${s.color} ${s.at}%`).join(", ");
  const gradient = type === "linear" ? `linear-gradient(${angle}deg, ${stopText})` : `radial-gradient(circle, ${stopText})`;
  const shadowValue = `${shadow.inset ? "inset " : ""}${shadow.x}px ${shadow.y}px ${shadow.blur}px ${shadow.spread}px ${hexToRgba(shadow.color, shadow.opacity)}`;
  const css = mode === "gradient" ? `background: ${gradient};` : `box-shadow: ${shadowValue};`;

  const updateStop = (id: number, patch: Partial<Stop>) => setStops(stops.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const set = (patch: Partial<Shadow>) => setShadow({ ...shadow, ...patch });

  return (
    <Columns>
      <Section title="설정" action={<Segmented options={MODES} value={mode} onChange={setMode} label="종류" />}>
        {mode === "gradient" ? (
          <>
            <Segmented options={TYPES} value={type} onChange={setType} label="모양" className="self-start" />
            {type === "linear" && <SliderRow label="각도" value={angle} min={0} max={360} unit="°" onChange={setAngle} />}
            <div className="flex flex-col gap-inline">
              {stops.map((s, i) => (
                <div key={s.id} className="flex items-center gap-inline">
                  <input type="color" aria-label={`${i + 1}번 색`} value={s.color} onChange={(e) => updateStop(s.id, { color: e.target.value })} className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent" />
                  <span className="w-16 font-mono text-xs">{s.color}</span>
                  <Range min={0} max={100} aria-label={`${i + 1}번 색 위치`} value={s.at} className="min-w-0 flex-1" onChange={(e) => updateStop(s.id, { at: Number(e.target.value) })} />
                  <span className="w-10 text-right font-mono text-xs tabular-nums">{s.at}%</span>
                  <RemoveButton label={`${i + 1}번 색 빼기`} disabled={stops.length <= 2} onClick={() => setStops(stops.filter((x) => x.id !== s.id))} />
                </div>
              ))}
              <Button size="sm" variant="outline" className="self-start" disabled={stops.length >= MAX_STOPS} onClick={() => setStops([...stops, { id: nextId++, color: "#1b8659", at: 50 }])}>
                <Plus aria-hidden />색 추가
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-inline">
            <SliderRow label="가로" value={shadow.x} min={-50} max={50} unit="px" onChange={(x) => set({ x })} />
            <SliderRow label="세로" value={shadow.y} min={-50} max={50} unit="px" onChange={(y) => set({ y })} />
            <SliderRow label="번짐" value={shadow.blur} min={0} max={100} unit="px" onChange={(blur) => set({ blur })} />
            <SliderRow label="퍼짐" value={shadow.spread} min={-50} max={50} unit="px" onChange={(spread) => set({ spread })} />
            <SliderRow label="진하기" value={shadow.opacity} min={0} max={100} unit="%" onChange={(opacity) => set({ opacity })} />
            <div className="flex flex-wrap items-center gap-group">
              <label className="flex items-center gap-inline text-sm">
                <span className="text-muted-foreground">색</span>
                <input type="color" aria-label="그림자 색" value={shadow.color} onChange={(e) => set({ color: e.target.value })} className="size-8 cursor-pointer rounded-md border border-input bg-transparent" />
              </label>
              <Check checked={shadow.inset} onChange={(inset) => set({ inset })}>안쪽(inset)</Check>
            </div>
          </div>
        )}
      </Section>

      <Section title="미리보기" action={<CopyButton text={css} />}>
        {/* 미리보기 바탕은 늘 흰색 — 그림자가 어두운 화면에서도 같게 보이게 */}
        <div className="flex h-56 items-center justify-center rounded-md border bg-white p-group">
          {mode === "gradient" ? (
            <div className="h-40 w-full max-w-72 rounded-md" style={{ background: gradient }} />
          ) : (
            <div className="h-32 w-48 rounded-md bg-white" style={{ boxShadow: shadowValue }} />
          )}
        </div>
        <pre className="overflow-x-auto rounded-md border p-group font-mono text-sm break-all whitespace-pre-wrap">{css}</pre>
      </Section>
    </Columns>
  );
}
