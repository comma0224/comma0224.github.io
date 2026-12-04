import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CheatsheetTool } from "./cheatsheet-tool";

export const metadata = toolMetadata("dev-cheatsheet");

export default function Page() {
  return (
    <ToolPage slug="dev-cheatsheet">
      <CheatsheetTool />
    </ToolPage>
  );
}
