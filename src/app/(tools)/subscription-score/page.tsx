import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ScoreTool } from "./score-tool";

export const metadata = toolMetadata("subscription-score");

export default function Page() {
  return (
    <ToolPage slug="subscription-score">
      <ScoreTool />
    </ToolPage>
  );
}
