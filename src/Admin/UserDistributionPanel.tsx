import { cn } from "@lila-care/design-system";
import type { PlanDto } from "@/api/plans";
import type { useSubscriptionOverview } from "@/Admin/useSubscriptionOverview";
import {
  countUsers,
  planDistribution,
  type MeterItem,
  type SubscriptionOverview,
} from "@/Admin/plansOverview";
import { formatCount, toRatio } from "@/Admin/dashboardFormat";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";

interface MetersProps {
  title: string;
  items: MeterItem[];
  fillClass: string;
}

// Bars are relative to the largest value of their own group.
function Meters({ title, items, fillClass }: MetersProps) {
  const max = Math.max(...items.map((item) => item.count));
  return (
    <div className="flex flex-col gap-3">
      <h3 className="type-admin-caption text-text-muted">{title}</h3>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-1.5"
            data-testid={`meter-${item.id}`}
          >
            <span className="flex justify-between gap-3">
              <span className="type-admin-body min-w-0 text-text-primary">
                {item.label}
              </span>
              <span className="type-admin-label text-text-primary">
                {formatCount(item.count)}
              </span>
            </span>
            <span
              className="h-1.5 overflow-hidden rounded-full bg-surface-subtle"
              aria-hidden="true"
            >
              {item.count > 0 && (
                <span
                  className={cn("block h-full min-w-2 rounded-full", fillClass)}
                  style={{ width: `${toRatio(item.count, max) * 100}%` }}
                />
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Distribution({
  overview,
  plans,
}: {
  overview: SubscriptionOverview;
  plans: PlanDto[];
}) {
  const { bienestar, clinico } = overview.stats.profileTiers;
  return (
    <>
      <Meters
        title="Por plan"
        items={planDistribution(countUsers(overview), plans)}
        fillClass="bg-primary"
      />
      <div className="flex flex-col gap-3 border-t border-admin-border-subtle pt-5">
        <Meters
          title="Por perfil de contenido"
          items={[
            { id: "bienestar", label: "Bienestar", count: bienestar },
            { id: "clinico", label: "Clínico", count: clinico },
          ]}
          fillClass="bg-teal-500"
        />
        <p className="type-admin-caption text-text-muted">
          Un perfil puede estar en ambos.
        </p>
      </div>
    </>
  );
}

interface UserDistributionPanelProps {
  overview: ReturnType<typeof useSubscriptionOverview>;
  plans: PlanDto[];
}

export function UserDistributionPanel({
  overview,
  plans,
}: UserDistributionPanelProps) {
  const { data, loading, error, refetch } = overview;

  return (
    <AdminPanel
      id="distribution"
      title="Distribución de usuarias"
      subtitle={
        data
          ? `Total: ${formatCount(data.stats.totalUsers)} usuarias`
          : undefined
      }
      className="gap-5 py-6 xl:w-95 xl:shrink-0"
      testId="distribution-panel"
    >
      {loading && <LedgerSkeleton rows={5} testId="distribution-loading" />}
      {!loading && error && (
        <LedgerError
          message={error}
          onRetry={refetch}
          testId="distribution-error"
        />
      )}
      {!loading && !error && data && (
        <Distribution overview={data} plans={plans} />
      )}
    </AdminPanel>
  );
}
