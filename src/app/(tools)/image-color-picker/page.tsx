import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PickerTool } from "./picker-tool";

export const metadata = toolMetadata("image-color-picker");

export default function Page() {
  return (
    <ToolPage slug="image-color-picker">
      <PickerTool />
    </ToolPage>
  );
}
