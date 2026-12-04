import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RouletteTool } from "./roulette-tool";

export const metadata = toolMetadata("roulette");

export default function Page() {
  return (
    <ToolPage slug="roulette">
      <RouletteTool />
    </ToolPage>
  );
}
