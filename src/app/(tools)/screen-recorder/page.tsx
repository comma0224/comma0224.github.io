import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ScreenTool } from "./screen-tool";

export const metadata = toolMetadata("screen-recorder");

export default function Page() {
  return (
    <ToolPage slug="screen-recorder">
      <ScreenTool />
    </ToolPage>
  );
}
