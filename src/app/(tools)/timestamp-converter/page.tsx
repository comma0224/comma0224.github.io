import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TimeTool } from "./time-tool";

export const metadata = toolMetadata("timestamp-converter");

export default function Page() {
  return (
    <ToolPage slug="timestamp-converter">
      <TimeTool />
    </ToolPage>
  );
}
