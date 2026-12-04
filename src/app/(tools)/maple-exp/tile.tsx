/* eslint-disable @next/next/no-img-element -- 게임 아이템·스킬 아이콘(도트) */
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 레벨업 계산 칸 — 구획(제목 + 오른쪽 버튼), 같은 너비 아이콘 칸 격자(40px 상자에 원래 크기, 아래 줄 높이 고정)

export function Block({ title, actions, children, className }: { title: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("@container flex min-w-0 flex-col gap-group rounded-md border p-group", className)}>
      <div className="flex flex-wrap items-center gap-inline">
        <h3 className="font-medium">{title}</h3>
        {actions && <div className="ml-auto flex items-center gap-inline">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** 이름표 + 칸 */
export function Labeled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-tight text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

export function TileGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-inline">{children}</div>;
}

const frame = (on: boolean, dim = false) => cn("flex min-w-0 flex-col items-center gap-tight rounded-md border p-inline", on ? "border-primary-text bg-primary-soft" : "border-border", dim && "opacity-60");

function Icon({ src }: { src?: string }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center">
      {src ? <img src={src} alt="" loading="lazy" className="max-h-10 max-w-10 object-contain" /> : <span className="flex size-8 items-center justify-center rounded-md border text-sm text-muted-foreground">%</span>}
    </span>
  );
}

const Name = ({ children }: { children: ReactNode }) => <span className="w-full truncate text-center text-xs">{children}</span>;
const Bottom = ({ children }: { children: ReactNode }) => <span className="flex h-7 w-full items-center justify-center">{children}</span>;

/** 눌러서 켜고 끄는 칸 — 아래 줄은 값 */
export function ToggleTile({ icon, name, title, value, on, dim, onToggle }: { icon?: string; name: string; title: string; value: ReactNode; on: boolean; dim?: boolean; onToggle: () => void }) {
  return (
    <button type="button" title={title} aria-pressed={on} className={cn(frame(on, dim), !on && "hover:bg-muted")} onClick={onToggle}>
      <Icon src={icon} />
      <Name>{name}</Name>
      <Bottom>
        <span className={cn("w-full truncate text-center text-xs tabular-nums", on ? "text-primary-text" : "text-muted-foreground")}>{value}</span>
      </Bottom>
    </button>
  );
}

/** 값을 고르거나 넣는 칸 — 아래 줄은 고르기·숫자 칸 */
export function InputTile({ icon, name, title, on, children }: { icon?: string; name: string; title: string; on: boolean; children: ReactNode }) {
  return (
    <div title={title} className={frame(on)}>
      <Icon src={icon} />
      <Name>{name}</Name>
      <Bottom>{children}</Bottom>
    </div>
  );
}
