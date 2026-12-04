"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// 글쇠 — [KeyboardEvent.code, 표시 글자, 폭(1 = 기본 글쇠)]. 코드가 빈 칸은 띄우기
type Key = [string, string, number?];

const letters = (codes: string) => [...codes].map((c): Key => [/\d/.test(c) ? `Digit${c}` : `Key${c}`, c]);

const MAIN: Key[][] = [
  [['Escape', 'Esc'], ['', '', 1], ['F1', 'F1'], ['F2', 'F2'], ['F3', 'F3'], ['F4', 'F4'], ['', '', 0.5], ['F5', 'F5'], ['F6', 'F6'], ['F7', 'F7'], ['F8', 'F8'], ['', '', 0.5], ['F9', 'F9'], ['F10', 'F10'], ['F11', 'F11'], ['F12', 'F12']],
  [['Backquote', '`'], ...letters('1234567890'), ['Minus', '-'], ['Equal', '='], ['Backspace', 'Backspace', 2]],
  [['Tab', 'Tab', 1.5], ...letters('QWERTYUIOP'), ['BracketLeft', '['], ['BracketRight', ']'], ['Backslash', '\\', 1.5]],
  [['CapsLock', 'Caps Lock', 1.75], ...letters('ASDFGHJKL'), ['Semicolon', ';'], ['Quote', "'"], ['Enter', 'Enter', 2.25]],
  [['ShiftLeft', 'Shift', 2.25], ...letters('ZXCVBNM'), ['Comma', ','], ['Period', '.'], ['Slash', '/'], ['ShiftRight', 'Shift', 2.75]],
  [['ControlLeft', 'Ctrl', 1.25], ['MetaLeft', 'Win', 1.25], ['AltLeft', 'Alt', 1.25], ['Space', 'Space', 6.25], ['AltRight', '한/영', 1.25], ['ControlRight', '한자', 1.25], ['ContextMenu', 'Menu', 1.25], ['MetaRight', 'Win', 1.25]],
];

const NAV: Key[][] = [
  [['PrintScreen', 'PrtSc'], ['ScrollLock', 'ScrLk'], ['Pause', 'Pause']],
  [['Insert', 'Ins'], ['Home', 'Home'], ['PageUp', 'PgUp']],
  [['Delete', 'Del'], ['End', 'End'], ['PageDown', 'PgDn']],
  [],
  [['', ''], ['ArrowUp', '↑'], ['', '']],
  [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']],
];

// 숫자 키패드 — [code, 글자, 가로 칸, 세로 칸]
const NUMPAD: [string, string, number?, number?][] = [
  ['NumLock', 'Num'], ['NumpadDivide', '/'], ['NumpadMultiply', '*'], ['NumpadSubtract', '-'],
  ['Numpad7', '7'], ['Numpad8', '8'], ['Numpad9', '9'], ['NumpadAdd', '+', 1, 2],
  ['Numpad4', '4'], ['Numpad5', '5'], ['Numpad6', '6'],
  ['Numpad1', '1'], ['Numpad2', '2'], ['Numpad3', '3'], ['NumpadEnter', 'Enter', 1, 2],
  ['Numpad0', '0', 2], ['NumpadDecimal', '.'],
];

// 한/영·한자 글쇠가 따로 있는 자판은 Lang1·Lang2 로 옴
const ALIAS: Record<string, string> = { Lang1: 'AltRight', Lang2: 'ControlRight', HangulMode: 'AltRight', HanjaMode: 'ControlRight' };

const ALL_CODES = [...MAIN.flat(), ...NAV.flat()].map(([code]) => code).filter(Boolean).concat(NUMPAD.map(([code]) => code));

// 헤더 검색창 같은 입력칸에서 친 글쇠는 그대로 둠 — 막으면 이 화면에서 검색어를 칠 수 없었음
const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));


function KeyCap({ code, label, held, tested, className, style }: { code: string; label: string; held: boolean; tested: boolean; className?: string; style?: React.CSSProperties }) {
  if (!code) return <span className={cn('h-9 shrink-0', className)} style={style} aria-hidden />;
  return (
    <span
      style={style}
      className={cn(
        'flex h-9 shrink-0 items-center justify-center rounded-md border px-tight text-xs whitespace-nowrap transition-colors',
        held ? 'border-primary bg-primary text-primary-foreground' : tested ? 'border-primary-text bg-primary-soft text-primary-text' : 'bg-background text-muted-foreground',
        className,
      )}
    >
      {label}
    </span>
  );
}

export function KeyboardTool() {
  const [held, setHeld] = useState<Set<string>>(new Set());
  const [tested, setTested] = useState<Set<string>>(new Set());
  const [last, setLast] = useState<{ key: string; code: string } | null>(null);
  const [maxHeld, setMaxHeld] = useState(0);
  const pressed = useRef(new Set<string>()); // 지금 누르고 있는 글쇠 — 같은 순간 여러 개가 와도 빠지지 않게 ref 로

  const onDown = useEffectEvent((e: KeyboardEvent) => {
    if (typing(e)) return;
    if (!e.ctrlKey && !e.metaKey) e.preventDefault();
    const code = ALIAS[e.code] ?? e.code;
    setLast({ key: e.key === ' ' ? 'Space' : e.key, code: e.code || '(없음)' });
    pressed.current.add(code);
    setHeld(new Set(pressed.current));
    setMaxHeld((m) => Math.max(m, pressed.current.size));
    setTested((t) => (t.has(code) ? t : new Set(t).add(code)));
  });

  const onUp = useEffectEvent((e: KeyboardEvent) => {
    if (typing(e)) return;
    const code = ALIAS[e.code] ?? e.code;
    pressed.current.delete(code);
    setHeld(new Set(pressed.current));
    setTested((t) => (t.has(code) ? t : new Set(t).add(code)));
  });

  // 창을 벗어나면 떼는 신호가 안 와서 누름 표시를 지움
  useEffect(() => {
    const down = (e: KeyboardEvent) => onDown(e);
    const up = (e: KeyboardEvent) => onUp(e);
    const blur = () => {
      pressed.current.clear();
      setHeld(new Set());
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
      blur();
    };
  }, []);

  const count = ALL_CODES.filter((c) => tested.has(c)).length;
  const cap = (k: Key, i: number) => (
    <KeyCap key={`${k[0]}-${i}`} code={k[0]} label={k[1]} held={held.has(k[0])} tested={tested.has(k[0])} style={{ width: `calc(${k[2] ?? 1} * 2.25rem + ${(k[2] ?? 1) - 1} * var(--spacing-tight))` }} />
  );

  return (
    <Section
      title="키보드"
      action={
        <Button size="sm" variant="outline" disabled={!tested.size} onClick={() => { setTested(new Set()); setLast(null); setMaxHeld(0); }}>
          처음부터
        </Button>
      }
    >
        <div className="flex flex-wrap items-center gap-x-group gap-y-inline text-sm text-muted-foreground">
          <span>확인 <b className="font-mono tabular-nums">{count}</b> / {ALL_CODES.length}</span>
          <span>동시에 최대 <b className="font-mono tabular-nums">{maxHeld}</b>개</span>
          <span>마지막 <b className="font-mono">{last ? `${last.key} (${last.code})` : '-'}</b></span>
        </div>
        <div className="overflow-x-auto pb-inline">
          <div className="flex w-max gap-group">
            <div className="flex flex-col gap-tight">
              {MAIN.map((row, r) => (
                <div key={r} className={cn('flex gap-tight', r === 0 && 'mb-inline')}>{row.map(cap)}</div>
              ))}
            </div>
            <div className="flex flex-col gap-tight">
              {NAV.map((row, r) => (
                <div key={r} className={cn('flex min-h-9 gap-tight', r === 0 && 'mb-inline')}>{row.map(cap)}</div>
              ))}
            </div>
            <div className="flex flex-col gap-tight">
              <span className="mb-inline h-9" aria-hidden />
              <div className="grid grid-cols-[repeat(4,2.25rem)] grid-rows-[repeat(5,2.25rem)] gap-tight">
              {NUMPAD.map(([code, label, w = 1, h = 1]) => (
                <KeyCap
                  key={code}
                  code={code}
                  label={label}
                  held={held.has(code)}
                  tested={tested.has(code)}
                  className="h-full w-full"
                  style={{ gridColumn: `span ${w}`, gridRow: `span ${h}` }}
                />
              ))}
              </div>
            </div>
          </div>
        </div>
    </Section>
  );
}
