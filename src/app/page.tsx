import { AppTile } from "@/components/tools/app-tile";
import { HomeTools } from "@/components/tools/home-tools";
import { ToolIcon } from "@/components/tools/tool-icon";
import { GROUPS, TOOLS, hrefOf } from "@/lib/tools";

// 첫 화면 — 휴대폰 앱 서랍처럼 도구 칸(comma.rest 와 같은 모양). 도구가 많아 묶음마다 나누고 위에 찾기 칸
export default function Home() {
  const groups = GROUPS.map((group) => ({
    group,
    items: TOOLS.filter((t) => t.group === group).map((t) => ({
      key: t.slug,
      text: `${t.name} ${t.slug} ${t.description}`.toLowerCase(),
      node: <AppTile href={hrefOf(t)} name={t.name} icon={<ToolIcon name={t.icon} />} />,
    })),
  })).filter((g) => g.items.length > 0);
  return (
    <>
      <h1 className="sr-only">COMMA 도구</h1>
      <HomeTools groups={groups} />
    </>
  );
}
