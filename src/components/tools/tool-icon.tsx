import { icons, type LucideProps } from "lucide-react";

// lib/tools 에 적힌 lucide 아이콘 이름(key-round) → 아이콘. 빌드 때만 그려서 아이콘 전체 목록이 방문자에게 가지 않는다
// 이름이 틀리면 빌드를 멈춘다 — 정적 사이트라 틀린 채 올라가면 고칠 때까지 공구 아이콘으로 남는다
export function ToolIcon({ name, ...props }: { name: string } & LucideProps) {
  const key = name.replace(/(?:^|-)([a-z0-9])/g, (_, c: string) => c.toUpperCase()) as keyof typeof icons;
  const Icon = icons[key];
  if (!Icon) throw new Error(`lucide 에 없는 아이콘: ${name}`);
  return <Icon aria-hidden {...props} />;
}
