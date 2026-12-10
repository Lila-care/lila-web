import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { LedgerBar } from "@/Admin/ledger/LedgerBar";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { share } from "@/Admin/summaryMetrics";

type PlanCount = DashboardStatsDto["subscriptions"]["byPlan"][number];

function PlanRow({ plan, total }: { plan: PlanCount; total: number }) {
  const planShare = share(plan.count, total);
  return (
    <li
      className="flex h-9 items-center gap-3"
      data-testid={`plans-by-plan-row-${plan.planId}`}
    >
      <span className="type-body-md min-w-0 flex-1 truncate text-text-primary sm:w-32 sm:flex-none">
        {plan.planName}
      </span>
      <LedgerBar
        ratio={planShare?.ratio ?? 0}
        className="hidden h-1.5 min-w-0 flex-1 bg-surface-muted sm:block"
        fillClassName="bg-brand-primary"
      />
      <span className="type-body-md w-10 shrink-0 text-right font-semibold tabular-nums text-text-primary">
        {formatCount(plan.count)}
      </span>
      <span className="type-body-sm w-12 shrink-0 text-right tabular-nums text-text-muted">
        {planShare ? formatPercent(planShare.ratio) : "—"}
      </span>
    </li>
  );
}

// "Suscriptoras por plan": the BE counts every subscription of a plan (also overdue or
// canceled ones), so the card says "todas" instead of the frame's "activas hoy".
export function PlansByPlanCard({ stats }: { stats: DashboardStatsDto }) {
  const { byPlan } = stats.subscriptions;
  const total = byPlan.reduce((sum, plan) => sum + plan.count, 0);

  return (
    <SummaryCard
      id="plans-overview-byPlan-title"
      title="Suscriptoras por plan"
      subtitle="Todas las suscripciones de cada plan"
      aside={
        <DefinitionTip
          label="¿Cómo se cuentan las suscriptoras por plan?"
          testId="plans-by-plan-definition"
          placement="end"
        >
          Cuenta todas las suscripciones de cada plan, también las vencidas o
          canceladas. El porcentaje es sobre el total de la lista.
        </DefinitionTip>
      }
      testId="plans-overview-byPlan"
    >
      {byPlan.length === 0 ? (
        <p
          className="type-body-sm py-2 text-text-secondary"
          data-testid="plans-by-plan-empty"
        >
          Todavía no hay suscripciones en ningún plan.
        </p>
      ) : (
        <ul>
          {byPlan.map((plan) => (
            <PlanRow key={plan.planId} plan={plan} total={total} />
          ))}
        </ul>
      )}
    </SummaryCard>
  );
}
