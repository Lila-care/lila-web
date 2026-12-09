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
  // Users lost from the previous step, shown as "−N se quedaron".
  dropped: number;
  href: string;
  testId: string;
}

// Figma Fila/Embudo (1212:3): label | bar | count | % over the previous step | drop-off |
// chevron. Navigable (the list of users at that step). The bar hides below `sm` to keep the
// numbers readable at 375px.
export function FunnelNavRow({
  label,
  count,
  ratio,
  dropped,
  href,
  testId,
}: FunnelNavRowProps) {
  return (
    <li data-testid={testId}>
      <Link
        href={href}
        className={`flex h-12 items-center gap-3 px-3 ${NAV_ROW_STATE_CLASS}`}
      >
        <span className="type-body-md min-w-0 flex-1 truncate text-text-primary sm:w-40 sm:flex-none">
          {label}
        </span>
        <LedgerBar
          ratio={ratio}
          className="hidden min-w-0 flex-1 shrink bg-surface-muted sm:block"
          fillClassName="bg-brand-primary"
        />
        <span className="type-body-md w-10 shrink-0 text-right font-semibold tabular-nums text-text-primary">
          {formatCount(count)}
        </span>
        <span className="type-body-sm w-12 shrink-0 text-right tabular-nums text-text-muted">
          {formatPercent(ratio)}
        </span>
        <span className="type-body-sm hidden w-32 shrink-0 text-right text-status-danger-text md:block">
          −{formatCount(dropped)} se quedaron
        </span>
        <NavChevron />
      </Link>
    </li>
  );
}
