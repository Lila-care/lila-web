import type { usePlans } from "@/Admin/usePlans";
import type { useSubscriptionOverview } from "@/Admin/useSubscriptionOverview";
import { RevenuePanel } from "@/Admin/RevenuePanel";
import { UserDistributionPanel } from "@/Admin/UserDistributionPanel";
import { RecentPaymentsPanel } from "@/Admin/RecentPaymentsPanel";
import { PlansLedger } from "@/Admin/PlansLedger";
import { buildPlanRows } from "@/Admin/planRows";
import { countUsers } from "@/Admin/plansOverview";
import { describeRenewalNote } from "@/Admin/plansFormat";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { LedgerButton } from "@/Admin/ledger/LedgerButton";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";
import { tabId, tabPanelId } from "@/Admin/ledger/tabIds";

interface PlansOverviewProps {
  plans: ReturnType<typeof usePlans>;
  overview: ReturnType<typeof useSubscriptionOverview>;
  onCreate: () => void;
  onEdit: (planId: string) => void;
}

// The catalog stays usable if the user counts fail: they show as "—".
function PlansPanel({ plans, overview, onCreate, onEdit }: PlansOverviewProps) {
  const loading = plans.loading || overview.loading;
  const counts = overview.data ? countUsers(overview.data) : null;
  const ready = !loading && !plans.error;

  return (
    <AdminPanel
      id="plans"
      title="Planes"
      subtitle={describeRenewalNote(plans.plans)}
      className="pt-6 pb-2"
      testId="plans-panel"
    >
      <div className="min-w-0 pt-4">
        {loading && <LedgerSkeleton rows={4} testId="plans-loading" />}
        {!loading && plans.error && (
          <LedgerError
            message="No pudimos cargar los planes."
            detail={plans.error}
            onRetry={plans.refetch}
            testId="plans-error"
          />
        )}
        {ready && plans.rows.length === 0 && (
          <LedgerEmptyState
            title="Todavía no hay planes creados"
            description="Creá el primer plan para empezar a ofrecer suscripciones."
            testId="plans-empty"
            action={
              <LedgerButton onClick={onCreate} data-testid="plans-empty-create">
                Crear plan
              </LedgerButton>
            }
          />
        )}
        {ready && plans.rows.length > 0 && (
          <PlansLedger
            rows={buildPlanRows(plans.rows, counts)}
            onEdit={onEdit}
          />
        )}
      </div>
    </AdminPanel>
  );
}

// The "Planes" tab: income, user distribution, plan catalog and latest payments. Each block
// loads and fails on its own.
export function PlansOverviewTab(props: PlansOverviewProps) {
  const { plans, overview } = props;
  return (
    <div
      role="tabpanel"
      id={tabPanelId("plans")}
      aria-labelledby={tabId("plans")}
      className="flex min-w-0 flex-col gap-6"
      data-testid="plans-section"
    >
      <div className="flex min-w-0 flex-col gap-6 xl:flex-row">
        <RevenuePanel overview={overview} plans={plans.plans} />
        <UserDistributionPanel overview={overview} plans={plans.plans} />
      </div>
      <PlansPanel {...props} />
      <RecentPaymentsPanel />
    </div>
  );
}
