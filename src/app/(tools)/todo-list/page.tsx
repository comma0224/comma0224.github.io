import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TodoTool } from "./todo-tool";

export const metadata = toolMetadata("todo-list");

export default function Page() {
  return (
    <ToolPage slug="todo-list">
      <TodoTool />
    </ToolPage>
  );
}
