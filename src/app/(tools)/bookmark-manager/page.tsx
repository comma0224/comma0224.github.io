import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { BookmarkTool } from "./bookmark-tool";

export const metadata = toolMetadata("bookmark-manager");

export default function Page() {
  return (
    <ToolPage slug="bookmark-manager">
      <BookmarkTool />
    </ToolPage>
  );
}
