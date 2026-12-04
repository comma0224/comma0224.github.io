import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { RemoverTool } from "./remover-tool";

export const metadata = toolMetadata("background-remover");

export default function Page() {
  return (
    <ToolPage slug="background-remover">
      <RemoverTool />
    </ToolPage>
  );
}
