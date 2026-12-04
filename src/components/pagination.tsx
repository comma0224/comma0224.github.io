"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

const BLOCK = 10;

/**
 * 페이지 넘기기 — ‹ 11 12 … 20 › 처럼 지금 페이지가 든 10개 묶음만(맨 앞·맨 뒤 번호는 두지 않는다 — 사용자 11-18). 한 페이지뿐이면 그리지 않는다.
 * 주소를 바꾸지 않는 버튼 방식 — 쓰는 쪽이 page 를 상태로 둔다. 전체 수를 모르는 목록은 totalPages 대신 hasNext(지금 번호만)
 */
export function Pagination({ page, totalPages, hasNext = false, onChange, className }: {
  /** 지금 페이지(1부터) */
  page: number;
  totalPages?: number;
  hasNext?: boolean;
  onChange: (page: number) => void;
  className?: string;
}) {
  const t = useT();
  const known = totalPages !== undefined;
  if (known ? totalPages <= 1 : page <= 1 && !hasNext) return null;
  const last = known ? totalPages : hasNext ? page + 1 : page;
  const go = (n: number) => onChange(Math.min(last, Math.max(1, n)));
  const start = Math.floor((page - 1) / BLOCK) * BLOCK + 1;
  const numbers = known ? Array.from({ length: Math.min(last, start + BLOCK - 1) - start + 1 }, (_, i) => start + i) : [page];
  return (
    <nav aria-label={t("페이지")} className={cn("flex flex-wrap items-center justify-center gap-tight", className)}>
      <Button variant="ghost" size="icon-sm" title={t("이전 페이지")} aria-label={t("이전 페이지")} disabled={page <= 1} onClick={() => go(page - 1)}>
        <ChevronLeft />
      </Button>
      {numbers.map((n) => (
        <Button key={n} variant={n === page ? "default" : "ghost"} size="sm" aria-current={n === page ? "page" : undefined} className="min-w-7 px-1.5 tabular-nums" onClick={() => go(n)}>
          {n}
        </Button>
      ))}
      <Button variant="ghost" size="icon-sm" title={t("다음 페이지")} aria-label={t("다음 페이지")} disabled={page >= last} onClick={() => go(page + 1)}>
        <ChevronRight />
      </Button>
    </nav>
  );
}
