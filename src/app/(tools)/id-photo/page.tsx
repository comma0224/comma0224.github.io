import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { PhotoTool } from "./photo-tool";

export const metadata = toolMetadata("id-photo");

export default function Page() {
  return (
    <ToolPage slug="id-photo">
      <PhotoTool />
    </ToolPage>
  );
}
