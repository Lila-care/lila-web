import { Link } from "wouter";
import { cn } from "@lila-care/design-system";
import type { AdminNavLink } from "@/Admin/adminNav";

interface AdminNavItemProps {
  link: AdminNavLink;
  active: boolean;
}

// Figma exports each icon in one color per frame; painting the exact asset through a mask lets
// one file serve both the default and the active state.
function NavIcon({ icon: Icon }: { icon: AdminNavLink["icon"] }) {
  if (typeof Icon !== "string") {
    return <Icon className="size-5 shrink-0" aria-hidden="true" />;
  }
  // Quoted: Vite inlines small SVGs as data URIs that contain spaces and quotes.
  const mask = `url("${Icon}") center / contain no-repeat`;
  return (
    <span
      className="size-5 shrink-0 bg-current"
      style={{ mask, WebkitMask: mask }}
      aria-hidden="true"
    />
  );
}

// Colors go on the inner span, not the <a>: index.css has an unlayered `a:hover { color }`
// that beats any utility on the link.
function toneClass(active: boolean): string {
  return active ? "bg-surface-brand-light text-primary" : "text-text-secondary";
}

// Rail (md) = icon over a short label; sidebar (lg) = icon beside the full label.
export function AdminNavItem({ link, active }: AdminNavItemProps) {
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      aria-label={link.label}
      className="block rounded-md"
      data-testid={`nav-item-${link.id}`}
    >
      <span
        className={cn(
          "flex flex-col items-center gap-1 rounded-md py-2 lg:flex-row lg:gap-3 lg:px-3 lg:py-2.5",
          toneClass(active),
        )}
      >
        <NavIcon icon={link.icon} />
        <span className="type-caption max-w-full truncate lg:hidden">
          {link.shortLabel ?? link.label}
        </span>
        <span
          className={cn(
            "type-admin-body hidden min-w-0 truncate lg:inline",
            active ? "text-primary" : "text-text-primary",
          )}
        >
          {link.label}
        </span>
      </span>
    </Link>
  );
}

// Mobile bottom tab: icon over label.
export function AdminTabItem({ link, active }: AdminNavItemProps) {
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      aria-label={link.label}
      className="flex h-16 min-w-0 flex-1 py-1"
      data-testid={`tab-item-${link.id}`}
    >
      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md",
          toneClass(active),
        )}
      >
        <NavIcon icon={link.icon} />
        <span className="type-caption max-w-full truncate">
          {link.shortLabel ?? link.label}
        </span>
      </span>
    </Link>
  );
}
