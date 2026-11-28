import type { PlanDto } from "@/api/plans";
import type { useSubscriptionOverview } from "@/Admin/useSubscriptionOverview";
import { SubscriptionSummary } from "@/Admin/SubscriptionSummary";
import { RevenueBars } from "@/Admin/RevenueBars";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";

interface RevenuePanelProps {
  overview: ReturnType<typeof useSubscriptionOverview>;
  plans: PlanDto[];
}

export function RevenuePanel({ overview, plans }: RevenuePanelProps) {
  const { data, loading, error, refetch } = overview;

  return (
    <AdminPanel
      id="revenue"
      title="Ingresos"
      subtitle="Suscripciones pagas · al día de hoy"
      className="flex-1 gap-5 py-6"
      testId="revenue-panel"
    >
      {loading && <LedgerSkeleton rows={3} testId="revenue-loading" />}
      {!loading && error && (
        <LedgerError message={error} onRetry={refetch} testId="revenue-error" />
      )}
      {!loading && !error && data && (
        <SubscriptionSummary overview={data} plans={plans} />
      )}
      <RevenueBars />
    </AdminPanel>
  );
}
