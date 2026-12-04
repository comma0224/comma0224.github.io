"use client";

import { Button } from "@/components/ui/button";
import { localValue } from "@/lib/local-value";
import { cn } from "@/lib/utils";
import { type Finger, HOME_KEYS, keyFor, ROWS } from "./keyboard";


type Lang = "ko" | "en";
const openStore = localValue("typing-practice:keyboard", true, (v) => (typeof v === "boolean" ? v : undefined));

// 키보드 구획 — 접기·펼치기(이 브라우저 기억, 처음엔 펼침). label 은 다음에 칠 글자(한글은 자모) 또는 글쇠 id(backspace·enter·space)
export function KeyboardPanel({ lang, label, miss }: { lang: Lang; label?: string | null; miss?: string | null }) {
  const open = openStore.use();
  const hit = label ? (["backspace", "enter", "space"].includes(label) ? { id: label, shift: null } : keyFor(label)) : null;
  return (
    <div className="flex flex-col gap-inline">
      <div className="flex h-7 items-center">
        <h3 className="text-sm font-medium">키보드</h3>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          aria-expanded={open}
          onClick={() => openStore.set(!open)}
        >
          {open ? "접기" : "펼치기"}
        </Button>
      </div>
      {open && <Keyboard lang={lang} next={hit?.id} shift={hit?.shift} miss={miss} />}
    </div>
  );
}

// 손가락 색 — 양손 같은 색, 엄지는 회색
const FINGER_CLASS: Record<Finger, string> = {
  pinky: "bg-danger-soft",
  ring: "bg-warning-soft",
  middle: "bg-tint-soft",
  index: "bg-info-soft",
  thumb: "bg-muted",
};
const FINGER_LEGEND: [Finger, string][] = [["pinky", "새끼"], ["ring", "약지"], ["middle", "중지"], ["index", "검지"], ["thumb", "엄지"]];

// 화면 키보드 — 다음에 칠 글쇠(next)와 Shift 를 보라로, 틀린 글쇠(miss)는 빨강 테두리로
function Keyboard({ lang, next, shift, miss }: { lang: Lang; next?: string | null; shift?: string | null; miss?: string | null }) {
  return (
    <div className="flex flex-col gap-inline">
      <div className="flex flex-col gap-tight select-none" aria-hidden>
        {ROWS.map((row, r) => (
          <div key={r} className={cn("flex gap-tight", r === 4 && "justify-center")}>
            {row.map((key) => {
              const label = lang === "ko" && key.ko ? key.ko : key.base;
              const sub = lang === "ko" && key.ko ? key.koShifted : key.shifted;
              const on = key.id === next || key.id === shift;
              return (
                <div
                  key={key.id}
                  style={{ flex: `${key.width ?? 1} 1 0` }}
                  className={cn(
                    "relative flex h-9 min-w-0 items-center justify-center rounded-md border text-sm transition-colors @md:h-11",
                    key.id.length === 1 ? "" : "text-xs text-muted-foreground",
                    on ? "border-primary bg-primary font-semibold text-primary-foreground" : cn("border-line", FINGER_CLASS[key.finger]),
                    key.id === miss && !on && "border-danger",
                  )}
                >
                  {sub && <span className={cn("absolute top-0.5 left-1 hidden text-2xs leading-none @md:block", on ? "text-primary-foreground" : "text-muted-foreground")}>{sub}</span>}
                  <span>{/[a-z]/.test(label) && label.length === 1 ? label.toUpperCase() : label}</span>
                  {HOME_KEYS.has(key.id) && <span className={cn("absolute bottom-1 h-0.5 w-2 rounded-full", on ? "bg-primary-foreground" : "bg-muted-foreground")} />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-inline text-xs text-muted-foreground">
        {FINGER_LEGEND.map(([f, name]) => (
          <span key={f} className="flex items-center gap-tight">
            <span className={cn("size-3 rounded-md border", FINGER_CLASS[f])} />
            {name}
          </span>
        ))}
      </div>
    </div>
  );
}
