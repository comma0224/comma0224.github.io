import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CidrTool } from "./cidr-tool";

export const metadata = toolMetadata("cidr-calculator");

export default function Page() {
  return (
    <ToolPage slug="cidr-calculator">
      <CidrTool />
    </ToolPage>
  );
}
