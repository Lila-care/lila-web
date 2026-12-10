import type { DashboardStatsDto } from "@/api/dashboard";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { FunnelNavRow } from "@/Admin/ledger/FunnelNavRow";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { conversionShare } from "@/Admin/summaryMetrics";

// "De Free a pago": the BE serves the registered cohort and how many hold an active subscription
// today. The steps in between (saw the plans, started the payment) are not tracked, so those
// rows say so and nothing is derived for them.
export function PlansFunnelCard({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  const { registered, activeSubscription } = stats.funnel;
  const conversion = conversionShare(stats);

  return (
    <SummaryCard
      id="plans-overview-funnel-title"
      title="De Free a pago"
      subtitle={`Registradas en los últimos ${days} días · % sobre las registradas`}
      aside={
        <DefinitionTip
          label="¿Cómo se lee De Free a pago?"
          testId="plans-funnel-definition"
          placement="end"
        >
          Parte de las cuentas registradas en el rango y cuenta cuántas tienen hoy una suscripción activa. Los pasos intermedios todavía no se miden.
        </DefinitionTip>
      }
      testId="plans-overview-funnel"
    >
      {registered === 0 ? (
        <p
          className="type-body-sm py-2 text-text-secondary"
          data-testid="plans-funnel-empty"
        >
          Nadie se registró en los últimos {days} días.
        </p>
      ) : (
        <ul>
          <FunnelNavRow
            testId="plans-funnel-row-registered"
            label="Registradas"
            count={registered}
            ratio={1}
          />
          <FunnelNavRow
            testId="plans-funnel-row-saw-plans"
            label="Vieron los planes"
            count={null}
            ratio={null}
          />
          <FunnelNavRow
            testId="plans-funnel-row-started-payment"
            label="Iniciaron el pago"
            count={null}
            ratio={null}
          />
          <FunnelNavRow
            testId="plans-funnel-row-active-subscription"
            label="Suscripción activa"
            count={activeSubscription}
            ratio={conversion?.ratio ?? null}
          />
        </ul>
      )}
    </SummaryCard>
  );
}
