import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummarySection } from "@/Admin/SummaryLayout";
import { conversionShare } from "@/Admin/summaryMetrics";

// Plan counts include every subscription of the plan (the BE's `count`), not only active ones.
function describePlans(plans: DashboardStatsDto["subscriptions"]["byPlan"]): string {
  if (plans.length === 0) return "Sin suscripciones por plan";
  return `Por plan (todas): ${plans.map((p) => `${p.planName} ${formatCount(p.count)}`).join(" · ")}`;
}

// "Ingresos": three read-only KPIs + the one navigable card (overdue payments). Churn needs a
// per-period cancellations count the BE does not serve, so it is shown as unavailable.
export function SummaryRevenueBlock({ stats }: { stats: DashboardStatsDto }) {
  const { byStatus, byPlan } = stats.subscriptions;
  const conversion = conversionShare(stats);

  return (
    <SummarySection
      id="summary-revenue-title"
      title="Ingresos"
      subtitle="Planes pagos · el detalle vive en Planes y pagos"
      testId="summary-revenue"
    >
      {stats.subscriptions.totalSubscribers === 0 && (
        <p
          className="type-body-sm text-text-secondary"
          data-testid="summary-revenue-empty"
        >
          Todavía no hay suscripciones. El MRR y los cobros aparecen cuando
          haya alguna.
        </p>
      )}
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-4">
        <KpiInformative
          testId="kpi-active-subscriptions"
          label="Suscripciones activas"
          definition="Suscripciones con estado activo hoy. El desglose por plan cuenta todas las suscripciones de cada plan, también las vencidas o canceladas."
          value={formatCount(byStatus.active)}
          variationUnavailable
          note={describePlans(byPlan)}
        />
        <KpiInformative
          testId="kpi-conversion"
          label="Conversión Free → pago"
          definition="De las cuentas registradas en el rango, el porcentaje que hoy tiene una suscripción activa."
          value={conversion ? formatPercent(conversion.ratio) : <MissingValue />}
          variationUnavailable
          note={
            conversion
              ? `${formatCount(conversion.part)} de ${formatCount(conversion.total)} registradas`
              : "Sin registradas en el periodo"
          }
        />
        <KpiInformative
          testId="kpi-churn"
          label="Churn de pago"
          definition="Porcentaje de suscriptoras que cancelaron en el periodo. El backend aún no entrega las cancelaciones por fecha."
          value={<MissingValue label="No disponible aún" />}
          variationUnavailable
        />
        <KpiNavigable
          testId="kpi-past-due"
          status="past_due"
          fluid
          label="Pagos vencidos"
          value={formatCount(byStatus.past_due)}
          description="Necesitan gestión de cobro"
          destinationLabel="Ver en Planes y pagos"
          href="/admin/plans"
        />
      </div>
    </SummarySection>
  );
}
