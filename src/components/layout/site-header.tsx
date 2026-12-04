import Link from "next/link";
import { SiteLogo } from "./site-logo";
import { ThemeMenu } from "./theme-menu";

/** 모든 화면 위 — comma.rest 헤더와 같은 모양(로그인·알림 없이 화면 설정만) */
export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="flex h-14 items-center justify-between px-group">
        <Link href="/" className="flex items-center gap-inline text-lg font-bold tracking-[0.06em]">
          <SiteLogo className="size-7" />
          <span className="bg-linear-135/srgb from-logo-1 via-logo-2 to-logo-3 bg-clip-text text-transparent">COMMA</span>
        </Link>
        <ThemeMenu />
      </div>
    </header>
  );
}
