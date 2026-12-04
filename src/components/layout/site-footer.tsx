import { COMMA } from "@/lib/tools";

const LINKS = [
  { href: COMMA, label: "comma.rest" },
  { href: "mailto:contact@comma.rest", label: "문의" },
];

/** 모든 화면 아래 — comma.rest 푸터와 같은 모양 */
export function SiteFooter() {
  return (
    <footer className="border-t">
      <nav className="flex min-h-14 flex-wrap items-center justify-end gap-x-group px-group py-group">
        {LINKS.map(({ href, label }) => (
          <a key={href} href={href} className="py-tight text-xs text-muted-foreground transition-colors hover:text-primary-text">
            {label}
          </a>
        ))}
      </nav>
    </footer>
  );
}
