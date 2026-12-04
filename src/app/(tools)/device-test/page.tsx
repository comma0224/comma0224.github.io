import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DeviceTool } from "./device-tool";

export const metadata = toolMetadata("device-test");

export default function Page() {
  return (
    <ToolPage slug="device-test">
      <DeviceTool />
    </ToolPage>
  );
}
