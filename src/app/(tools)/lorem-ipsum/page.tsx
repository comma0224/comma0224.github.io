import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { LoremTool } from "./lorem-tool";

export const metadata = toolMetadata("lorem-ipsum");

export default function Page() {
  return (
    <ToolPage slug="lorem-ipsum">
      <LoremTool />
    </ToolPage>
  );
}
