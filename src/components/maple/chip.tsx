import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** 눌린 채로 남는 칩 — 메이플 계산기의 장비 레벨·할인·이벤트처럼 몇 개 중 고르거나 켜고 끄는 것 */
export function Chip({ on, onClick, children, title, disabled }: { on: boolean; onClick: () => void; children: ReactNode; title?: string; disabled?: boolean }) {
  return (
    <Button size="sm" variant="outline" aria-pressed={on} title={title} disabled={disabled} className="aria-pressed:border-primary-text aria-pressed:bg-primary-soft aria-pressed:text-primary-text" onClick={onClick}>
      {children}
    </Button>
  );
}

/** 칩 여러 개를 묶는 이름표(label 로 감싸면 이름표를 눌러도 첫 칩이 눌려서 div) */
export function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-tight text-sm" role="group" aria-label={label}>
      <span className="font-medium">{label}</span>
      <div className="flex flex-wrap gap-tight">{children}</div>
    </div>
  );
}
