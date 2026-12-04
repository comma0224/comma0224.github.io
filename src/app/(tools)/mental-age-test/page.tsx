import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { MentalAgeTool } from "./mental-age-tool";

export const metadata = toolMetadata("mental-age-test");

export default function Page() {
  return (
    <ToolPage slug="mental-age-test">
      <MentalAgeTool />
    </ToolPage>
  );
}
