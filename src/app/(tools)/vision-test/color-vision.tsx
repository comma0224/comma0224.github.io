"use client";

import { useEffect, useRef, useState } from "react";
import { InfoList } from "@/components/kit/info-list";
import { StatTiles } from "@/components/kit/stat-tiles";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { randomIndex } from "@/lib/random";
import { drawPlate, makePlates, type Plate } from "./plates";

type Answer = number | null; // null = 안 보임

export function ColorVision() {
  const [plates, setPlates] = useState<{ list: Plate[]; seed: number } | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = answers.length;
  const current = plates && index < plates.list.length ? plates.list[index] : null;

  useEffect(() => {
    if (canvas.current && current && plates) drawPlate(canvas.current, current, plates.seed + index * 7919);
  }, [current, plates, index]);

  const done = plates && index >= plates.list.length;
  const wrong = (kind: Plate["kind"]) => (plates ? plates.list.filter((p, i) => p.kind === kind && answers[i] !== p.digit).length : 0);
  const total = (kind: Plate["kind"]) => (plates ? plates.list.filter((p) => p.kind === kind).length : 0);
  const score = (kind: Plate["kind"]) => `${total(kind) - wrong(kind)}/${total(kind)}`;

  return (
    <Section title="색각 검사" action={<Button size="sm" variant={plates ? "outline" : "default"} onClick={() => (setPlates({ list: makePlates(randomIndex), seed: randomIndex(1_000_000) + 1 }), setAnswers([]))}>{plates ? "처음부터" : "검사 시작"}</Button>}>
      {current && (
        <>
          <span className="text-xs text-muted-foreground">{index + 1} / {plates!.list.length} · 3초 안에 보이는 숫자</span>
          <div className="flex justify-center rounded-md border p-group"><canvas ref={canvas} className="aspect-square w-full max-w-[300px]" aria-label="색각 검사 그림" /></div>
          <div className="grid max-w-sm grid-cols-5 gap-inline">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => <Button key={n} variant="outline" className="font-mono" onClick={() => setAnswers([...answers, n])}>{n}</Button>)}
            <Button variant="outline" className="text-muted-foreground" onClick={() => setAnswers([...answers, null])}>안 보여요</Button>
          </div>
        </>
      )}
      {done && (
        <>
          <StatTiles items={[["기본", score("control")], ["적록", score("redGreen")], ["청황", score("blueYellow")]]} />
          {wrong("control") > 0 ? (
            <p className="text-sm text-warning">기본 그림을 틀렸어요.. 야간 모드·블루라이트 필터를 끄고 다시 해 주세요</p>
          ) : (
            <InfoList items={[["적록 색각", wrong("redGreen") >= 2 ? "이상이 있을 수 있어요" : "이상 없어 보여요"], ["청황 색각", wrong("blueYellow") >= 1 ? "이상이 있을 수 있어요" : "이상 없어 보여요"]]} />
          )}
        </>
      )}
    </Section>
  );
}
