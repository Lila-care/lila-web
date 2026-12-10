import { Link } from "wouter";
import type { LucideIcon } from "lucide-react";
import { cn } from "@lila-care/design-system";

export type AdminNavTone = "default" | "neutral";

export interface AdminNavLink {
  id: string;
  href: string;
  label: string;
  // Mobile bottom tab only: 8 sections leave ~47px per tab, too narrow for a long label.
  tabLabel?: string;
  icon: LucideIcon;
}

interface AdminNavItemProps {
  link: AdminNavLink;
  active: boolean;
  tone: AdminNavTone;
}

// Rail (md) and tab bar: active state is a 2px mark on the edge and icons are teal in every
// state. From lg (sidebar, Figma 1213:15) the item is a 40px row and the active one is filled
// with `surface/brand-light` + brand text, so the mark is hidden there. Colors go on the inner
// icon/label, not the <a>: index.css has an unlayered `a:hover { color }` that beats any
// utility on the link.
function activeMarkClass(tone: AdminNavTone): string {
  return tone === "neutral" ? "bg-surface-brand-light" : "bg-teal-500";
}

const ICON_CLASS = "size-5 shrink-0 text-teal-500";

// Keyboard focus: the rail and the tab bar sit on the dark `nav-background`, so the ring is the
// light brand surface there; the sidebar (lg) is white and takes the ledger's teal ring. Drawn
// inside the box so the rail's edge never clips it. Without this the link falls back to the
// browser's default ring, recolored by the design system to brand/50 (1.3:1 on the dark rail).
const NAV_FOCUS_CLASS =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-surface-brand-light lg:focus-visible:outline-teal-700";

function sidebarIconClass(active: boolean): string {
  return cn(
    ICON_CLASS,
    active ? "lg:text-brand-primary" : "lg:text-text-secondary",
  );
}

// Rail (md) = icon over an 11/16 label that wraps to two lines; sidebar (lg) = icon beside a 14px regular label.
function sidebarLabelClass(active: boolean): string {
  return cn(
    "line-clamp-2 px-1 text-center lg:type-body-md lg:line-clamp-none lg:truncate lg:px-0 lg:text-left",
    active
      ? "type-caption-medium text-text-on-brand lg:text-brand-primary"
      : "type-caption text-surface-brand-light lg:text-text-primary",
  );
}

export function AdminNavItem({ link, active, tone }: AdminNavItemProps) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      aria-label={link.tabLabel ? link.label : undefined}
      className={cn(
        "relative flex h-16 flex-col items-center justify-center gap-1 lg:h-10 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-[10px] lg:px-3",
        NAV_FOCUS_CLASS,
        active && "lg:bg-surface-brand-light",
      )}
      data-testid={`nav-item-${link.id}`}
    >
      {active && (
        <span
          className={cn(
            "absolute inset-y-0 left-0 w-0.5 lg:hidden",
            activeMarkClass(tone),
          )}
          aria-hidden="true"
          data-testid="nav-active-mark"
        />
      )}
      <Icon className={sidebarIconClass(active)} aria-hidden="true" />
      <span className={sidebarLabelClass(active)}>{link.label}</span>
    </Link>
  );
}

// Mobile bottom tab (Figma 375, 75x64 per item with 5 sections): icon over label, active mark
// on the top edge.
export function AdminTabItem({ link, active, tone }: AdminNavItemProps) {
  const Icon = link.icon;
  return (
    <Link
      href={link.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1",
        NAV_FOCUS_CLASS,
      )}
      data-testid={`tab-item-${link.id}`}
    >
      {active && (
        <span
          className={cn(
            "absolute inset-x-0 top-0 h-0.5",
            activeMarkClass(tone),
          )}
          aria-hidden="true"
        />
      )}
      <Icon className={ICON_CLASS} aria-hidden="true" />
      <span
        className={cn(
          "truncate",
          active
            ? "type-caption-medium text-text-on-brand"
            : "type-caption text-surface-brand-light",
        )}
      >
        {link.tabLabel ?? link.label}
      </span>
    </Link>
  );
}
