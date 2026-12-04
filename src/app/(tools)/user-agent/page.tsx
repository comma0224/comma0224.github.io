import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { UaTool } from "./ua-tool";

export const metadata = toolMetadata("user-agent");

export default function Page() {
  return (
    <ToolPage slug="user-agent">
      <UaTool />
    </ToolPage>
  );
}
