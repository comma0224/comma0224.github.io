import type { Metadata } from "next";
import type { ReactNode } from "react";
import { HelpTip } from "@/components/help-tip";
import { toolOf } from "@/lib/tools";

// 모든 도구 화면의 공통 틀 — 이름·설명은 lib/tools 에서. page.tsx 는 이렇게만 쓴다:
//   export const metadata = toolMetadata("base64");
//   export default function Page() { return <ToolPage slug="base64"><Base64 /></ToolPage>; }

function must(slug: string) {
  const tool = toolOf(slug);
  if (!tool) throw new Error(`lib/tools 에 없는 도구: ${slug}`); // 빌드에서 멈춘다
  return tool;
}

export function toolMetadata(slug: string): Metadata {
  const tool = must(slug);
  return { title: tool.name, description: tool.description, alternates: { canonical: `/${slug}/` } };
}

export function ToolPage({ slug, children }: { slug: string; children: ReactNode }) {
  const tool = must(slug);
  return (
    <div className="@container flex flex-col gap-section">
      <div className="flex items-center gap-tight">
        <h1 className="text-2xl font-bold">{tool.name}</h1>
        <HelpTip label={`${tool.name} 설명`}>{tool.description}</HelpTip>
      </div>
      {children}
    </div>
  );
}
