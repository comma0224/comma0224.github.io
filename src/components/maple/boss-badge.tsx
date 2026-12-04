import { cn } from "@/lib/utils";

// 보스 난이도 배지 — 게임 보스 고르기 창처럼 영문·색(사용자 11-03, 색은 globals.css --color-boss-*). 메이플 서치 보스 탭·메이플 플랜 주간 보스
const STYLE: Record<string, [string, string]> = {
  이지: ["EASY", "border-boss-easy-border bg-boss-easy text-white"],
  노멀: ["NORMAL", "border-boss-normal-border bg-boss-normal text-white"],
  하드: ["HARD", "border-boss-hard-border bg-boss-hard text-white"],
  카오스: ["CHAOS", "border-boss-chaos-border bg-boss-chaos text-boss-chaos-text"],
  익스트림: ["EXTREME", "border-boss-extreme-border bg-boss-extreme text-boss-extreme-text"],
};

export function BossBadge({ difficulty, className }: { difficulty: string; className?: string }) {
  const [label, color] = STYLE[difficulty] ?? [difficulty, "border-foreground bg-foreground text-background"];
  return <span className={cn("rounded-sm border px-1 text-2xs leading-3.5 font-bold whitespace-nowrap", color, className)}>{label}</span>;
}

