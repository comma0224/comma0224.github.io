"use client";

import { useEffect, useRef, useState } from 'react';
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// MouseEvent.button 순서 — 0 왼쪽 · 1 가운데(휠) · 2 오른쪽 · 3 뒤로 · 4 앞으로
const BUTTONS = ['왼쪽', '가운데', '오른쪽', '뒤로', '앞으로'];
// 손을 뗀 뒤 이보다 빨리 다시 눌리면 스위치가 튀는 '더블클릭 오작동'으로 봄
const CHATTER_MS = 80;

interface Count {
  clicks: number;
  chatter: number;
  gap: number | null; // 마지막으로 뗐다가 다시 누른 간격(ms)
}

const empty = (): Count[] => BUTTONS.map(() => ({ clicks: 0, chatter: 0, gap: null }));
const clock = () => performance.now();


export function MouseTool() {
  const [counts, setCounts] = useState<Count[]>(empty);
  const [down, setDown] = useState<boolean[]>(() => BUTTONS.map(() => false));
  const [wheel, setWheel] = useState({ up: 0, down: 0 });
  const [doubles, setDoubles] = useState(0);
  const lastUp = useRef<(number | null)[]>(BUTTONS.map(() => null));

  function press(button: number) {
    if (button < 0 || button >= BUTTONS.length) return;
    const now = clock();
    const prev = lastUp.current[button];
    const gap = prev === null ? null : Math.round(now - prev);
    setCounts((list) => list.map((c, i) => (i === button ? { clicks: c.clicks + 1, chatter: c.chatter + (gap !== null && gap < CHATTER_MS ? 1 : 0), gap } : c)));
    setDown((list) => list.map((d, i) => (i === button ? true : d)));
  }

  function release(button: number) {
    if (button < 0 || button >= BUTTONS.length) return;
    lastUp.current[button] = clock();
    setDown((list) => list.map((d, i) => (i === button ? false : d)));
  }

  // 휠은 칸 안에서 화면이 스크롤되지 않게 직접 받음 (React onWheel 은 막을 수 없는 수동 리스너)
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setWheel((w) => (e.deltaY < 0 ? { ...w, up: w.up + 1 } : e.deltaY > 0 ? { ...w, down: w.down + 1 } : w));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  function reset() {
    setCounts(empty());
    setWheel({ up: 0, down: 0 });
    setDoubles(0);
    lastUp.current = BUTTONS.map(() => null);
  }

  return (
    <Section title="마우스" action={<Button size="sm" variant="outline" onClick={reset}>처음부터</Button>}>
        <div
          ref={box}
          role="application"
          aria-label="마우스 단추를 누를 칸"
          className="flex h-48 cursor-pointer items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground select-none"
          onMouseDown={(e) => {
            if (e.button !== 0) e.preventDefault(); // 가운데 자동 스크롤·옆 단추 이동 막기
            press(e.button);
          }}
          onMouseUp={(e) => {
            if (e.button !== 0) e.preventDefault();
            release(e.button);
          }}
          onMouseLeave={() => setDown((list) => list.map(() => false))}
          onDoubleClick={() => setDoubles((n) => n + 1)}
          onContextMenu={(e) => e.preventDefault()}
          onAuxClick={(e) => e.preventDefault()}
        >
          여기서 눌러 보세요
        </div>

        <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-inline">
          {BUTTONS.map((name, i) => (
            <li key={name} className={cn('flex flex-col gap-tight rounded-md border p-group transition-colors', down[i] && 'border-primary-text bg-primary-soft')}>
              <span className="text-xs text-muted-foreground">{name}</span>
              <span className="font-mono text-base font-semibold tabular-nums">{counts[i].clicks}번</span>
              <span className={cn('text-xs tabular-nums', counts[i].chatter ? 'font-semibold text-danger' : 'text-muted-foreground')}>오작동 의심 {counts[i].chatter}번</span>
              <span className="text-xs text-muted-foreground tabular-nums">간격 {counts[i].gap === null ? '-' : `${counts[i].gap}ms`}</span>
            </li>
          ))}
          <li className="flex flex-col gap-tight rounded-md border p-group">
            <span className="text-xs text-muted-foreground">휠</span>
            <span className="font-mono text-base font-semibold tabular-nums">↑{wheel.up} ↓{wheel.down}</span>
            <span className="text-xs text-muted-foreground tabular-nums">더블클릭 {doubles}번</span>
          </li>
        </ul>
    </Section>
  );
}
