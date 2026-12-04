import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { StrengthTool } from "./strength-tool";

export const metadata = toolMetadata("password-strength");

export default function Page() {
  return (
    <ToolPage slug="password-strength">
      <StrengthTool />
    </ToolPage>
  );
}
