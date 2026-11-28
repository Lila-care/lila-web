import { cn } from "@lila-care/design-system";
import { useRevenueHistory } from "@/Admin/useBilling";
import type { MonthlyRevenueDto } from "@/api/payments";
import { formatCompactCurrency } from "@/Admin/dashboardFormat";
import { formatMonthLabel } from "@/Admin/bogotaDate";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";

const MAX_BAR_PX = 68;

interface BarProps {
  entry: MonthlyRevenueDto;
  max: number;
  current: boolean;
}

function Bar({ entry, max, current }: BarProps) {
  const height = Math.round((entry.collectedInCents / max) * MAX_BAR_PX);
  return (
    <li className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
      <span
        className={cn(
          "type-admin-caption whitespace-nowrap",
          current ? "text-primary" : "text-text-muted",
        )}
      >
        {formatCompactCurrency(entry.collectedInCents)}
      </span>
      <span
        className={cn(
          "w-full rounded-t-[6px]",
          current ? "bg-primary" : "bg-surface-brand-medium",
        )}
        style={{ height }}
        aria-hidden="true"
      />
      <span
        className={cn(
          "type-admin-caption",
          current ? "text-text-primary" : "text-text-secondary",
        )}
      >
        {formatMonthLabel(entry.month)}
      </span>
    </li>
  );
}

function BarList({ months }: { months: MonthlyRevenueDto[] }) {
  const max = Math.max(...months.map((m) => m.collectedInCents));
  if (!(max > 0)) {
    return (
      <p
        className="type-admin-body text-text-secondary"
        data-testid="revenue-history-empty"
      >
        Todavía no hay cobros aprobados en estos meses.
      </p>
    );
  }
  return (
    <ul className="flex items-end gap-2 sm:gap-4" data-testid="revenue-history">
      {months.map((entry, index) => (
        <Bar
          key={entry.month}
          entry={entry}
          max={max}
          current={index === months.length - 1}
        />
      ))}
    </ul>
  );
}

// Money collected per month (approved payments), the current month highlighted.
export function RevenueBars() {
  const { data, loading, error, refetch } = useRevenueHistory();

  return (
    <div className="flex flex-col gap-3 border-t border-admin-divider pt-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="type-admin-caption text-text-muted">
          Ingresos cobrados
        </h3>
        <span className="type-admin-caption text-text-muted">
          Últimos 6 meses
        </span>
      </div>
      {loading && <LedgerSkeleton rows={2} testId="revenue-history-loading" />}
      {!loading && error && (
        <LedgerError
          message={error}
          onRetry={refetch}
          testId="revenue-history-error"
        />
      )}
      {!loading && !error && data && <BarList months={data} />}
    </div>
  );
}
