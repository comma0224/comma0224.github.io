import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CountdownTool } from "./countdown-tool";

export const metadata = toolMetadata("countdown");

export default function Page() {
  return (
    <ToolPage slug="countdown">
      <CountdownTool />
    </ToolPage>
  );
}
