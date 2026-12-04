import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { CarTool } from "./car-tool";

export const metadata = toolMetadata("car-tax");

export default function Page() {
  return (
    <ToolPage slug="car-tax">
      <CarTool />
    </ToolPage>
  );
}
