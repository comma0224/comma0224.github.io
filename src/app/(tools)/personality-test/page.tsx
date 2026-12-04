import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PersonalityTool } from "./personality-tool";

export const metadata = toolMetadata("personality-test");

export default function Page() {
  return (
    <ToolPage slug="personality-test">
      <PersonalityTool />
    </ToolPage>
  );
}
