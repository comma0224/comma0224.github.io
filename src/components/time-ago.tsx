"use client";

import { dateTime, md, ymd } from "@/lib/format";

// 목록·표의 날짜(사용자 11-18): 1~59초 전 · 1~59분 전 · 1~23시간 전 · 그 뒤는 날짜 10-01(해가 다르면 2025-10-01).
// 마우스를 올리면 정확한 시각. 시각은 보는 사람의 시간대로
function timeAgo(date: Date, now = Date.now()): string {
  const s = Math.floor((now - date.getTime()) / 1000);
  if (s >= 0 && s < 60) return `${Math.max(1, s)}초 전`;
  if (s >= 0 && s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s >= 0 && s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return date.getFullYear() === new Date(now).getFullYear() ? md(date) : ymd(date);
}

export function TimeAgo({ iso }: { iso: string }) {
  const d = new Date(iso);
  return (
    <time dateTime={iso} title={dateTime(d)} suppressHydrationWarning>
      {timeAgo(d)}
    </time>
  );
}
