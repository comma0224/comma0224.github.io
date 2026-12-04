import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { T } from "@/lib/i18n";

// 불러오는 중·비었음·불러오기 실패 — 목록·화면이 내용 대신 보여 주는 상태. 자리만 잡을 땐 ui/skeleton

const spinnerSize = { sm: "size-4 border-2", md: "size-6 border-2", lg: "size-9 border-[3px]" };

/** 불러오는 중(돌아가는 고리) — 화면 낭독기엔 '불러오고 있어요'(글자로 둬야 서버 부품 안에서도 번역된다) */
export function Spinner({ size = "md", className }: { size?: keyof typeof spinnerSize; className?: string }) {
  return (
    <span role="status" className={cn("inline-block animate-spin rounded-full border-primary-text border-t-transparent align-middle", spinnerSize[size], className)}>
      <span className="sr-only">
        <T w="불러오고 있어요" />
      </span>
    </span>
  );
}

/**
 * 빈 목록·찾은 것 없음 — 한 줄(+ 필요하면 버튼 같은 것). heading 이면 화면 전체가 이 안내뿐일 때라 제목(h1)으로.
 * 문구는 기본 '비어 있어요..', 찾기·거르기 결과가 없으면 found(→ '못 찾았어요..') — 무엇이 없는지 붙이지 않는다(루트 CLAUDE.md '문구·다국어').
 * title 은 이유가 있는 상태만(불러오기 실패·꺼짐·먼저 할 일)
 */
export function EmptyState({ title, found, children, heading, className }: { title?: ReactNode; found?: boolean; children?: ReactNode; heading?: boolean; className?: string }) {
  const Title = heading ? "h1" : "p";
  return (
    <div className={cn("flex flex-col items-center justify-center gap-inline px-group py-section text-center", className)}>
      <Title className="text-sm text-muted-foreground">{title ?? <T w={found ? "못 찾았어요.." : "비어 있어요.."} />}</Title>
      {children}
    </div>
  );
}

/** 처음 받기 실패 — 오류 문장 + '다시 시도'(onRetry 가 없으면 문장만) */
export function LoadError({ error, onRetry, className }: { error: string; onRetry?: () => void; className?: string }) {
  return (
    <EmptyState title={error} className={className}>
      {onRetry && (
        <Button size="sm" variant="outline" onClick={onRetry}>
          <T w="다시 시도" />
        </Button>
      )}
    </EmptyState>
  );
}
