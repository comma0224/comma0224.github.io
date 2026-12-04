import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { OneToFiftyTool } from "./one-to-fifty-tool";

export const metadata = toolMetadata("one-to-fifty");

export default function Page() {
  return (
    <ToolPage slug="one-to-fifty">
      <OneToFiftyTool />
    </ToolPage>
  );
}
