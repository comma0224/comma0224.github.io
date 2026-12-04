import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PlaceholderTool } from "./placeholder-tool";

export const metadata = toolMetadata("placeholder-image");

export default function Page() {
  return (
    <ToolPage slug="placeholder-image">
      <PlaceholderTool />
    </ToolPage>
  );
}
