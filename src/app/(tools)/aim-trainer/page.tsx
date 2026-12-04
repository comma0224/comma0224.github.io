import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { AimTrainerTool } from "./aim-trainer-tool";

export const metadata = toolMetadata("aim-trainer");

export default function Page() {
  return (
    <ToolPage slug="aim-trainer">
      <AimTrainerTool />
    </ToolPage>
  );
}
