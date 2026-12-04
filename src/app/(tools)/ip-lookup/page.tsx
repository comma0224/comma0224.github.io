import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { IpTool } from "./ip-tool";

export const metadata = toolMetadata("ip-lookup");

export default function Page() {
  return (
    <ToolPage slug="ip-lookup">
      <IpTool />
    </ToolPage>
  );
}
