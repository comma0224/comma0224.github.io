import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PickerTool } from "./picker-tool";

export const metadata = toolMetadata("random-picker");

export default function Page() {
  return (
    <ToolPage slug="random-picker">
      <PickerTool />
    </ToolPage>
  );
}
