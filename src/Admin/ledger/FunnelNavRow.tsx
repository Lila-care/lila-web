import { Link } from "wouter";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { LedgerBar } from "@/Admin/ledger/LedgerBar";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { NAV_ROW_STATE_CLASS } from "@/Admin/ledger/navigableStyles";

interface FunnelNavRowProps {
  label: string;
  count: number;
  // Share of the previous step (0..1).
  ratio: number;
  // Share of the first step drawn by the bar (defaults to `ratio`).
  barRatio?: number;
  // Users lost from the previous step, shown as "−N <droppedLabel>"; omit for the first step.
  dropped?: number;
  droppedLabel?: string;
  href: string;
  testId: string;
  // Dev catalog only: render the hover state statically.
  previewHover?: boolean;
}

// Figma Fila/Embudo (1212:3): label | bar | count | % over the previous step | drop-off |
// chevron. Navigable (the list of users at that step). The bar hides below `sm` to keep the
// numbers readable at 375px.
export function FunnelNavRow({
  label,
  count,
  ratio,
  barRatio,
  dropped,
  droppedLabel = "se quedaron",
  href,
  testId,
  previewHover = false,
}: FunnelNavRowProps) {
  return (
    <li data-testid={testId}>
      <Link
        href={href}
        data-preview={previewHover ? "hover" : undefined}
        className={`flex h-9 items-center gap-3 px-3 ${NAV_ROW_STATE_CLASS}`}
      >
        <span className="type-body-md min-w-0 flex-1 truncate text-text-primary sm:w-37.5 sm:flex-none">
          {label}
        </span>
        <LedgerBar
          ratio={barRatio ?? ratio}
          className="hidden h-1.5 min-w-0 flex-1 shrink bg-surface-muted sm:block sm:w-38.5 sm:flex-none"
          fillClassName="bg-brand-primary"
        />
        <span className="type-body-md w-9 shrink-0 text-right font-semibold tabular-nums text-text-primary">
          {formatCount(count)}
        </span>
        <span className="type-body-sm w-11 shrink-0 text-right tabular-nums text-text-muted">
          {formatPercent(ratio)}
        </span>
        <span className="type-body-sm hidden shrink-0 text-right text-status-danger-text md:block md:w-34">
          {dropped !== undefined &&
            `−${formatCount(dropped)} ${droppedLabel}`}
        </span>
        <NavChevron />
      </Link>
    </li>
  );
}
