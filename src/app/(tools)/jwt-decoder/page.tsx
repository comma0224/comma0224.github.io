import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { JwtTool } from "./jwt-tool";

export const metadata = toolMetadata("jwt-decoder");

export default function Page() {
  return (
    <ToolPage slug="jwt-decoder">
      <JwtTool />
    </ToolPage>
  );
}
