import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { ChosungQuizTool } from "./chosung-quiz-tool";

export const metadata = toolMetadata("chosung-quiz");

export default function Page() {
  return (
    <ToolPage slug="chosung-quiz">
      <ChosungQuizTool />
    </ToolPage>
  );
}
