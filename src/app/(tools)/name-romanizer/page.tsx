import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RomanizerTool } from "./romanizer-tool";

export const metadata = toolMetadata("name-romanizer");

export default function Page() {
  return (
    <ToolPage slug="name-romanizer">
      <RomanizerTool />
    </ToolPage>
  );
}
