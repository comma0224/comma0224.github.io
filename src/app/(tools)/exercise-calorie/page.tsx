import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ExerciseTool } from "./exercise-tool";

export const metadata = toolMetadata("exercise-calorie");

export default function Page() {
  return (
    <ToolPage slug="exercise-calorie">
      <ExerciseTool />
    </ToolPage>
  );
}
