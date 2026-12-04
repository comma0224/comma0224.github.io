import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RentTool } from "./rent-tool";

export const metadata = toolMetadata("rent-conversion");

export default function Page() {
  return (
    <ToolPage slug="rent-conversion">
      <RentTool />
    </ToolPage>
  );
}
