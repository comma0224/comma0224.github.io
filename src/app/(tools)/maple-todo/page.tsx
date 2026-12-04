import { ToolPage, toolMetadata } from "@/components/tools/tool-page";
import { TodoTool } from "./maple-todo-tool";

export const metadata = toolMetadata("maple-todo");

export default function Page() {
  return (
    <ToolPage slug="maple-todo">
      <TodoTool />
    </ToolPage>
  );
}
