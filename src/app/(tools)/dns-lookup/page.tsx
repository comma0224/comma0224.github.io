import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DnsTool } from "./dns-tool";

export const metadata = toolMetadata("dns-lookup");

export default function Page() {
  return (
    <ToolPage slug="dns-lookup">
      <DnsTool />
    </ToolPage>
  );
}
