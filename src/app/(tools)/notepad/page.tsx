import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { NotepadTool } from "./notepad-tool";

export const metadata = toolMetadata("notepad");

export default function Page() {
  return (
    <ToolPage slug="notepad">
      <NotepadTool />
    </ToolPage>
  );
}
