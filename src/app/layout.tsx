import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Toaster } from "@/components/toast";
import { themeScript } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL("https://comma0224.github.io"),
  title: { default: "COMMA 도구", template: "%s · COMMA 도구" },
  description: "로그인 없이 바로 쓰는 계산기·변환기·메이플 도구 모음",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0f0f0f" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        {/* 화면 모드·색 테마를 그리기 전에 붙인다 — 기본값으로 번쩍였다 바뀌지 않게 */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var l=JSON.parse(localStorage.getItem("lang"));if(l==="en"||l==="ja")document.documentElement.lang=l}catch(e){}})()` }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-5xl flex-1 px-group py-section">{children}</main>
        <SiteFooter />
        <Toaster />
      </body>
    </html>
  );
}
