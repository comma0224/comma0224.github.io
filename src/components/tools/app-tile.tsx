import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// 휴대폰 앱 서랍 모양(옛 사이트처럼, 사용자 11-17) — 바깥 상자 없이 테두리 아이콘 칸 + 아래 이름(두 줄 자리 고정, 줄이 들쭉날쭉하지 않게)
// 칸 크기: 휴대폰 56px · PC 64px, 아이콘은 테마의 진한 색(next/CLAUDE.md 색)

/** 칸들을 놓는 격자 — 칸 폭(80px)만큼 들어가는 대로 한 줄에 놓고, 남는 폭은 칸 사이로 나눈다 */
export function AppTileGrid({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-y-group", className)}>{children}</div>;
}

export function AppTile({ href, name, icon }: { href: string; name: string; icon: ReactNode }) {
  return (
    <Link
      href={href}
      className="group flex flex-col items-center gap-tight text-center text-xs leading-tight break-keep outline-none"
    >
      <span className="flex size-14 items-center justify-center rounded-md border text-primary-icon transition-colors group-hover:bg-muted group-focus-visible:ring-3 group-focus-visible:ring-ring/50 md:size-16 [&_svg]:size-7 md:[&_svg]:size-8">
        {icon}
      </span>
      <span className="h-[2lh] w-20 transition-colors group-hover:text-primary-text">
        <span className="line-clamp-2">{name}</span>
      </span>
    </Link>
  );
}

/** 받는 동안 자리 — 같은 칸 크기(회색 채움은 '불러오는 중' 상태에만) */
export function AppTileLoading() {
  return (
    <div className="flex flex-col items-center gap-tight">
      <div className="size-14 animate-pulse rounded-md bg-muted md:size-16" />
      <div className="h-3 w-12 animate-pulse rounded-md bg-muted" />
    </div>
  );
}
