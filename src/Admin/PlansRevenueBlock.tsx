import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatCurrency } from "@/Admin/dashboardFormat";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummarySection } from "@/Admin/SummaryLayout";
import { MRR_DEFINITION, describeActiveSubscribers } from "@/Admin/summaryMetrics";

// Figma 1220:1698: three read-only KPIs (220px) and two cards of ~228px.
const REVENUE_ROW_CLASS =
  "grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,11.5rem))_minmax(0,1fr)_minmax(0,1fr)]";

// "Ingresos": MRR and the overdue count are real (`/stats`, same figures as the Resumen). The
// BE has no subscription start dates nor cancellations by date, so "Nuevas suscripciones" and
// "Churn de pago" are shown as unavailable; neither card has a filtered list to lead to.
export function PlansRevenueBlock({ stats }: { stats: DashboardStatsDto }) {
  const { byStatus, mrrInCents, totalSubscribers } = stats.subscriptions;

  return (
    <SummarySection
      id="plans-overview-revenue-title"
      title="Ingresos"
      subtitle="Foto de hoy · no depende del rango"
      testId="plans-overview-revenue"
    >
      {totalSubscribers === 0 && (
        <p
          className="type-body-sm text-text-secondary"
          data-testid="plans-overview-revenue-empty"
        >
          Todavía no hay suscripciones. El MRR y los cobros aparecen cuando
          haya alguna.
        </p>
      )}
      <div className={REVENUE_ROW_CLASS}>
        <KpiInformative
          testId="plans-kpi-mrr"
          label="MRR"
          definition={MRR_DEFINITION}
          value={formatCurrency(mrrInCents)}
          variationUnavailable
          note={describeActiveSubscribers(byStatus.active)}
        />
        <KpiInformative
          testId="plans-kpi-new-subscriptions"
          label="Nuevas suscripciones"
          definition="Suscripciones que empezaron en el periodo. El backend no guarda la fecha de alta de forma confiable."
          value={<MissingValue label="No disponible aún" />}
        />
        <KpiInformative
          testId="plans-kpi-churn"
          label="Churn de pago"
          definition="Porcentaje de suscriptoras que cancelaron en el periodo. El backend aún no entrega las cancelaciones por fecha."
          value={<MissingValue label="No disponible aún" />}
        />
        <KpiNavigable
          testId="plans-kpi-past-due"
          status="past_due"
          fluid
          label="Pagos vencidos"
          value={formatCount(byStatus.past_due)}
          description="Las ves en la pestaña Suscriptoras, estado «Pago vencido»"
          destinationLabel=""
          href={null}
        />
        <KpiNavigable
          testId="plans-kpi-early-adopter"
          status="at_risk"
          fluid
          label="Early Adopter por vencer"
          value={<MissingValue label="No disponible aún" />}
          description="El backend no entrega todavía cuándo termina el precio especial"
          destinationLabel=""
          href={null}
        />
      </div>
    </SummarySection>
  );
}
