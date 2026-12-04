import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { Base64Tool } from "./base64-tool";

export const metadata = toolMetadata("base64");

export default function Page() {
  return (
    <ToolPage slug="base64">
      <Base64Tool />
    </ToolPage>
  );
}
