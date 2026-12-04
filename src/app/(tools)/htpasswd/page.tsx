import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { HtpasswdTool } from "./htpasswd-tool";

export const metadata = toolMetadata("htpasswd");

export default function Page() {
  return (
    <ToolPage slug="htpasswd">
      <HtpasswdTool />
    </ToolPage>
  );
}
