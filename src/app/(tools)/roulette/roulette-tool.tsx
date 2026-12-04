"use client";

import { useEffect, useRef, useState } from "react";
import { Columns } from "@/components/kit/columns";
import { Notice } from "@/components/kit/notice";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { randomIndex } from "@/lib/random";

const MAX_ITEMS = 30;
const SPIN_MS = 4000;
const SIZE = 320;
// 칸 색 — 옅은 토큰 색을 돌아가며 (글자는 글자색)
const SLICE_COLORS = ["primary-soft", "info-soft", "warning-soft", "danger-soft", "tint-soft"];

const parseItems = (text: string) => text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, MAX_ITEMS);

export function RouletteTool() {
  const [text, setText] = useState("짜장면\n짬뽕\n볶음밥\n탕수육\n김밥\n라면");
  const [angle, setAngle] = useState(0);
  const [pending, setPending] = useState<string | null>(null); // 돌아가는 동안 멈출 후보 — 있으면 돌아가는 중
  const [result, setResult] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);

  const items = parseItems(text);
  const itemsKey = items.join("\n");
  const spinning = pending !== null;

  // 목록 글자가 같으면 다시 그리지 않음
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const list = itemsKey ? itemsKey.split("\n") : [];
    const dpr = window.devicePixelRatio || 1;
    el.width = SIZE * dpr;
    el.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const color = (name: string) => css.getPropertyValue(`--color-${name}`).trim();
    const r = SIZE / 2;
    ctx.clearRect(0, 0, SIZE, SIZE);
    const n = Math.max(list.length, 1);
    const slice = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const start = -Math.PI / 2 + i * slice; // 0번 칸이 12시에서 시계 방향으로 시작
      // 마지막 칸이 첫 칸과 같은 색이 되지 않게
      const colorIndex = i === n - 1 && n % SLICE_COLORS.length === 1 && n > 1 ? 1 : i % SLICE_COLORS.length;
      ctx.beginPath();
      ctx.moveTo(r, r);
      ctx.arc(r, r, r - 2, start, start + slice);
      ctx.closePath();
      ctx.fillStyle = list.length ? color(SLICE_COLORS[colorIndex]) : color("muted");
      ctx.fill();
      ctx.strokeStyle = color("border");
      ctx.lineWidth = 1;
      ctx.stroke();
      if (!list.length) continue;
      ctx.save();
      ctx.translate(r, r);
      ctx.rotate(start + slice / 2);
      ctx.fillStyle = color("foreground");
      ctx.font = `600 ${n > 16 ? 11 : 14}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(list[i].length > 10 ? `${list[i].slice(0, 9)}…` : list[i], r - 16, 0);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(r, r, 14, 0, Math.PI * 2);
    ctx.fillStyle = color("background");
    ctx.fill();
    ctx.strokeStyle = color("border");
    ctx.stroke();
  }, [itemsKey]);

  useEffect(() => {
    if (pending === null) return;
    const id = setTimeout(() => {
      setPending(null);
      setResult(pending);
      setHistory((h) => [pending, ...h].slice(0, 10));
    }, SPIN_MS);
    return () => clearTimeout(id);
  }, [pending]);

  function spin() {
    if (items.length < 2 || spinning) return;
    const n = items.length;
    const pick = randomIndex(n);
    const slice = 360 / n;
    // 고른 칸 안의 가장자리를 피한 한 점이 12시에 오도록
    const target = pick * slice + slice * (0.15 + randomIndex(70) / 100);
    setAngle(angle - (angle % 360) + 360 * 6 + (360 - target));
    setResult(null);
    setPending(items[pick]);
  }

  function removePicked() {
    if (!result) return;
    const lines = text.split(/\r?\n/);
    const index = lines.findIndex((l) => l.trim() === result);
    if (index >= 0) lines.splice(index, 1);
    setText(lines.join("\n"));
    setResult(null);
  }

  return (
    <Columns>
      <Section title="돌림판" action={<Button size="sm" disabled={items.length < 2 || spinning} onClick={spin}>{spinning ? "돌아가는 중" : "돌리기"}</Button>}>
        <div className="mx-auto flex w-full max-w-80 flex-col items-center gap-tight">
          <span aria-hidden className="text-xl leading-none">▼</span>
          <canvas
            ref={canvas}
            aria-label="돌림판"
            role="img"
            className="aspect-square w-full"
            style={{ transform: `rotate(${angle}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.6, 0.15, 1)` : "none" }}
          />
        </div>
        {result && (
          <Notice variant="info" className="flex flex-wrap items-center gap-inline">
            <span>뽑힌 후보: <strong className="text-base">{result}</strong></span>
            <Button size="sm" variant="outline" className="ml-auto" onClick={removePicked}>뽑힌 후보 빼기</Button>
          </Notice>
        )}
      </Section>

      <Section title="후보" action={<Button size="sm" variant="ghost" disabled={!text || spinning} onClick={() => { setText(""); setResult(null); }}>지우기</Button>}>
        <Textarea aria-label="후보" rows={10} value={text} disabled={spinning} placeholder="한 줄에 하나씩" onChange={(e) => setText(e.target.value)} />
        <span className="text-xs text-muted-foreground">{items.length}개 (최대 {MAX_ITEMS}개)</span>
        {history.length > 0 && (
          <div className="flex flex-col gap-tight">
            <h3 className="text-sm font-medium">최근 결과</h3>
            <p className="text-sm break-all">{history.join(" · ")}</p>
          </div>
        )}
      </Section>
    </Columns>
  );
}
