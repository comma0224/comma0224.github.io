import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { DiscountTool } from "./discount-tool";

export const metadata = toolMetadata("discount-calculator");

export default function Page() {
  return (
    <ToolPage slug="discount-calculator">
      <DiscountTool />
    </ToolPage>
  );
}
