import { cn } from "@lila-care/design-system";
import type { PlanDto } from "@/api/plans";
import { countUsers, type SubscriptionOverview } from "@/Admin/plansOverview";
import {
  formatCount,
  formatCurrency,
  formatPercent,
  toRatio,
} from "@/Admin/dashboardFormat";
import { describePlanPrice } from "@/Admin/plansFormat";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import type { DotTone } from "@/Admin/ledger/dotTone";

interface StatusSlice {
  id: string;
  label: string;
  count: number;
  tone: DotTone;
  barClass: string;
}

function statusSlices(overview: SubscriptionOverview): StatusSlice[] {
  const { past_due, canceled } = overview.stats.subscriptions.byStatus;
  return [
    {
      id: "active",
      label: "Activas",
      count: countUsers(overview).paid,
      tone: "primary",
      barClass: "bg-primary",
    },
    {
      id: "past-due",
      label: "Pago vencido",
      count: past_due,
      tone: "warning",
      barClass: "bg-status-warning",
    },
    {
      id: "canceled",
      label: "Canceladas",
      count: canceled,
      tone: "neutral",
      barClass: "bg-border-strong",
    },
  ];
}

// "118 suscripciones activas · Premium a $ 19.900 / mes" — the price only when there is a
// single paid plan on sale to talk about.
function describeActive(active: number, plans: PlanDto[]): string {
  const noun = active === 1 ? "suscripción activa" : "suscripciones activas";
  const base = `${formatCount(active)} ${noun}`;
  const onSale = plans.filter(
    (plan) => plan.status === "active" && plan.amountInCents > 0,
  );
  if (onSale.length !== 1) return base;
  const [{ name, amountInCents, intervalDays }] = onSale;
  return `${base} · ${name} a ${describePlanPrice(amountInCents, intervalDays)}`;
}

function StatusBreakdown({ slices }: { slices: StatusSlice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.count, 0);
  return (
    <div className="flex min-w-60 flex-1 flex-col gap-3">
      <h3 className="type-admin-caption text-text-muted">
        Suscripciones por estado
      </h3>
      <div
        className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-surface-subtle"
        aria-hidden="true"
      >
        {slices
          .filter((slice) => slice.count > 0)
          .map((slice) => (
            <span
              key={slice.id}
              className={cn("h-full", slice.barClass)}
              style={{ flexGrow: slice.count }}
            />
          ))}
      </div>
      <ul className="flex flex-col gap-2.5">
        {slices.map((slice) => (
          <li
            key={slice.id}
            className="type-admin-body flex items-center gap-2.5 text-text-primary"
            data-testid={`status-${slice.id}`}
          >
            <span className="min-w-0 flex-1">
              <StatusDot tone={slice.tone}>{slice.label}</StatusDot>
            </span>
            <span className="type-admin-label">{formatCount(slice.count)}</span>
            <span className="type-admin-caption w-10 text-right text-text-muted">
              {formatPercent(toRatio(slice.count, total))}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SubscriptionSummary({
  overview,
  plans,
}: {
  overview: SubscriptionOverview;
  plans: PlanDto[];
}) {
  return (
    <div className="flex flex-wrap gap-x-12 gap-y-6">
      <div className="flex max-w-full min-w-0 flex-col gap-1.5">
        <h3 className="type-admin-caption text-text-muted">
          Ingreso mensual recurrente (MRR)
        </h3>
        <p
          className="type-admin-display text-primary"
          data-testid="revenue-mrr"
        >
          {formatCurrency(overview.stats.subscriptions.mrrInCents)}
        </p>
        <p className="type-admin-caption text-text-muted">
          {describeActive(countUsers(overview).paid, plans)}
        </p>
      </div>
      <StatusBreakdown slices={statusSlices(overview)} />
    </div>
  );
}
