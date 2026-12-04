import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PasswordTool } from "./password-tool";

export const metadata = toolMetadata("password-generator");

export default function Page() {
  return (
    <ToolPage slug="password-generator">
      <PasswordTool />
    </ToolPage>
  );
}
