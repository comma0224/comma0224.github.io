import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { NicknameTool } from "./nickname-tool";

export const metadata = toolMetadata("nickname-generator");

export default function Page() {
  return (
    <ToolPage slug="nickname-generator">
      <NicknameTool />
    </ToolPage>
  );
}
