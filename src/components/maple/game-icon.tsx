/* eslint-disable @next/next/no-img-element -- NEXON·게임 자료 도트 그림(크기 제각각, 원래 크기로) */
import { cn } from "@/lib/utils";

/** NEXON 아이콘 — 작은 도트 그림이라 확대해도 또렷하게 */
export function GameIcon({ src, size, className }: { src: string; size?: number; className?: string }) {
  return <img src={src} alt="" width={size} height={size} loading="lazy" className={cn("[image-rendering:pixelated]", className)} />;
}

// NEXON 캐릭터 그림은 300px 정사각형 가운데에 캐릭터가 작게 있다 — 가운데(가로 100~200, 세로 95~215)만 잘라 크게
const CROP = { x: 100, y: 95, w: 100, h: 120 };

/** 캐릭터 그림(가운데만) — width 에 맞춰 키운다 */
export function CharacterLook({ src, alt, width }: { src: string; alt: string; width: number }) {
  const scale = width / CROP.w;
  return (
    <div className="relative shrink-0 overflow-hidden" style={{ width, height: CROP.h * scale }}>
      <img
        src={src}
        alt={alt}
        width={300 * scale}
        height={300 * scale}
        loading="lazy"
        className="absolute max-w-none [image-rendering:pixelated]"
        style={{ left: -CROP.x * scale, top: -CROP.y * scale }}
      />
    </div>
  );
}
