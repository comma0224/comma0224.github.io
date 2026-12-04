import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { FoodTool } from "./food-tool";

export const metadata = toolMetadata("food-calorie");

export default function Page() {
  return (
    <ToolPage slug="food-calorie">
      <FoodTool />
    </ToolPage>
  );
}
