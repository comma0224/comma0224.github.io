import Link from "next/link";
import { EmptyState } from "@/components/status";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-group py-section">
      <EmptyState title="찾을 수 없어요.." />
      <Link href="/" className="text-sm text-primary-text hover:underline">
        첫 화면
      </Link>
    </div>
  );
}
