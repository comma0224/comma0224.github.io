import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ReactionTool } from "./reaction-tool";

export const metadata = toolMetadata("reaction-test");

export default function Page() {
  return (
    <ToolPage slug="reaction-test">
      <ReactionTool />
    </ToolPage>
  );
}
