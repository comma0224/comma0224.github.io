"use client";

import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { pad2, weekday, ym, ymd } from "@/lib/format";
import { T, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// 날짜·시각 고르기 — 브라우저 기본 칸(type=date·time)은 브라우저마다 모양이 달라 사이트 부품으로(사용자 11-21). Field 처럼 이름표까지 그린다.
// 값은 글자 그대로 'YYYY-MM-DD'·'HH:MM'(비면 ''). required 는 숨은 칸이 맡는다 — 빈 채 제출하면 알림(Toaster)이 칸 이름으로 알리고 고르는 버튼으로 포커스

const TRIGGER =
  "flex h-9 w-full min-w-0 items-center gap-inline rounded-lg border border-input bg-transparent px-2.5 text-left text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:border-ring disabled:pointer-events-none disabled:border-border disabled:bg-muted disabled:text-disabled-foreground md:text-sm";
const POPUP =
  "rounded-lg border bg-popover p-inline text-popover-foreground outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0";
const CELL = "flex items-center justify-center rounded-md text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:text-disabled-foreground";
const PICKED = "bg-primary text-primary-foreground hover:bg-primary";

const toDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (s: string, n: number) => {
  const d = toDate(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};

/** 이름표 + 고르는 버튼 + 팝업 — 날짜·시각이 같이 쓰는 틀 */
function Picker({ label, value, text, icon, required, disabled, open, onOpenChange, children }: {
  label: string;
  value: string;
  text: string;
  icon: ReactNode;
  required?: boolean;
  disabled?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  return (
    <div className="flex flex-col gap-tight text-sm">
      <span className="font-medium">{label}</span>
      <Popover.Root open={open} onOpenChange={onOpenChange}>
        <Popover.Trigger ref={trigger} disabled={disabled} className={TRIGGER} aria-label={value ? `${label} ${text}` : label}>
          <span className={cn("flex-1 truncate", !value && "text-muted-foreground")}>{text}</span>
          <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner side="bottom" align="start" sideOffset={4} className="isolate z-50">
            <Popover.Popup ref={popup} className={POPUP} initialFocus={() => popup.current?.querySelector<HTMLElement>("[data-start]") ?? true}>
              {children}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
      {required && (
        <input aria-label={label} required value={value} onChange={() => {}} tabIndex={-1} aria-hidden className="sr-only" onFocus={() => trigger.current?.focus()} />
      )}
    </div>
  );
}

/** 날짜 칸 — 달력에서 고른다. min·max 밖은 못 고름, required 가 아니면 '지우기' */
export function DateField({ label, value, onChange, min, max, required, disabled }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [focus, setFocus] = useState(""); // 키보드로 옮겨 다니는 날
  const grid = useRef<HTMLDivElement>(null);
  const today = ymd();
  const view = (focus || today).slice(0, 7); // 보고 있는 달 'YYYY-MM' — 닫혀 있을 땐(focus 없음) 이번 달로 계산만 해 둔다(빈 값이면 날짜가 깨져 미리 굽기가 멈췄다, 12-05)
  const out = (d: string) => (!!min && d < min) || (!!max && d > max);

  useEffect(() => {
    if (open && focus) grid.current?.querySelector<HTMLElement>(`[data-day="${focus}"]`)?.focus();
  }, [open, focus]);

  const pick = (d: string) => {
    onChange(d);
    setOpen(false);
  };
  const moveMonth = (n: number) => {
    const d = toDate(focus);
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    setFocus(ymd(d));
  };
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (step) {
      e.preventDefault();
      setFocus(addDays(focus, step));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      moveMonth(e.key === "PageUp" ? -1 : 1);
    }
  };

  // 보는 달의 칸 — 앞뒤는 빈칸, 주는 일요일부터
  const first = toDate(`${view}-01`);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(first.getDay()).fill(null), ...Array.from({ length: days }, (_, i) => `${view}-${pad2(i + 1)}`)];
  const sunday = toDate(addDays(`${view}-01`, -first.getDay()));

  return (
    <Picker
      label={label}
      value={value}
      text={value ? `${value} (${weekday(toDate(value))})` : t("날짜")}
      icon={<CalendarDays />}
      required={required}
      disabled={disabled}
      open={open}
      onOpenChange={(o) => {
        if (o) setFocus(value || (min && today < min ? min : today));
        setOpen(o);
      }}
    >
      {focus && (
        <div className="flex w-64 flex-col gap-inline">
          <div className="flex items-center justify-between">
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("이전 달")} onClick={() => moveMonth(-1)}>
              <ChevronLeft />
            </Button>
            <span className="font-medium">{ym(first)}</span>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={t("다음 달")} onClick={() => moveMonth(1)}>
              <ChevronRight />
            </Button>
          </div>
          <div ref={grid} role="grid" aria-label={ym(first)} onKeyDown={onKey} className="grid grid-cols-7 gap-tight text-center">
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className="py-tight text-xs text-muted-foreground">
                {weekday(new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate() + i))}
              </span>
            ))}
            {cells.map((d, i) =>
              d ? (
                <button
                  key={d}
                  type="button"
                  data-day={d}
                  data-start={d === focus || undefined}
                  tabIndex={d === focus ? 0 : -1}
                  disabled={out(d)}
                  aria-pressed={d === value}
                  aria-label={`${d} (${weekday(toDate(d))})`}
                  onClick={() => pick(d)}
                  className={cn(CELL, "h-8", d === today && "font-semibold text-primary-text", d === value && PICKED)}
                >
                  {Number(d.slice(8))}
                </button>
              ) : (
                <span key={`_${i}`} />
              ),
            )}
          </div>
          <div className="flex justify-between">
            <Button type="button" variant="ghost" size="sm" disabled={out(today)} onClick={() => pick(today)}>
              <T w="오늘" />
            </Button>
            {!required && value && (
              <Button type="button" variant="ghost" size="sm" onClick={() => pick("")}>
                <T w="지우기" />
              </Button>
            )}
          </div>
        </div>
      )}
    </Picker>
  );
}

/** 시각 칸 — 시·분 두 줄에서 고른다(24시간). 분을 고르면 닫힌다, step 은 분 간격 */
export function TimeField({ label, value, onChange, step = 1, required, disabled }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  step?: number;
  required?: boolean;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const [h, m] = value ? value.split(":") : ["", ""];

  // 열면 고른 시·분이 보이게
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => box.current?.querySelectorAll<HTMLElement>("[aria-selected=true]").forEach((el) => el.scrollIntoView({ block: "center" })));
  }, [open]);

  const column = (name: string, list: string[], picked: string, set: (v: string) => void) => (
    <div role="listbox" aria-label={name} className="flex h-56 w-14 flex-col gap-tight overflow-y-auto">
      {list.map((v) => (
        <button key={v} type="button" role="option" aria-selected={v === picked} data-start={(v === picked && name === t("시")) || undefined} onClick={() => set(v)} className={cn(CELL, "h-8 shrink-0", v === picked && PICKED)}>
          {v}
        </button>
      ))}
    </div>
  );

  return (
    <Picker label={label} value={value} text={value || t("시각")} icon={<Clock />} required={required} disabled={disabled} open={open} onOpenChange={setOpen}>
      <div ref={box} className="flex flex-col gap-inline">
        <div className="flex gap-inline">
          {column(t("시"), Array.from({ length: 24 }, (_, i) => pad2(i)), h, (v) => onChange(`${v}:${m || "00"}`))}
          {column(t("분"), Array.from({ length: Math.ceil(60 / step) }, (_, i) => pad2(i * step)), m, (v) => {
            onChange(`${h || "00"}:${v}`);
            setOpen(false);
          })}
        </div>
        {!required && value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => (onChange(""), setOpen(false))}>
            <T w="지우기" />
          </Button>
        )}
      </div>
    </Picker>
  );
}
