import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RateTool } from "./rate-tool";

export const metadata = toolMetadata("exchange-rate");

export default function Page() {
  return (
    <ToolPage slug="exchange-rate">
      <RateTool />
    </ToolPage>
  );
}
