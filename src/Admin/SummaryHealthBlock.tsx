import type { DashboardStatsDto } from "@/api/dashboard";
import {
  formatCount,
  formatCurrency,
  formatPercent,
} from "@/Admin/dashboardFormat";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummarySection } from "@/Admin/SummaryLayout";
import { activationShare, retentionShare } from "@/Admin/summaryMetrics";
import type { CohortShare } from "@/Admin/summaryMetrics";

function shareValue(share: CohortShare | null) {
  return share ? formatPercent(share.ratio) : <MissingValue />;
}

function shareNote(share: CohortShare | null, verb: string): string {
  return share
    ? `${formatCount(share.part)} de ${formatCount(share.total)} nuevas ${verb}`
    : "Sin nuevas usuarias en el periodo";
}

function hasNoActivity(stats: DashboardStatsDto): boolean {
  return (
    stats.newUsers.total === 0 &&
    stats.activeUsers.total === 0 &&
    stats.funnel.registered === 0
  );
}

// "Salud de Lila": five read-only KPIs. None links anywhere (informative); the ⓘ states the
// real calculation. The variation vs. the previous period is not served by the BE.
export function SummaryHealthBlock({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  const activation = activationShare(stats);
  const retention = retentionShare(stats);
  const activeSubscriptions = stats.subscriptions.byStatus.active;

  return (
    <SummarySection
      id="summary-health-title"
      title="Salud de Lila"
      subtitle={`Indicadores globales · últimos ${days} días`}
      testId="summary-health"
    >
      {hasNoActivity(stats) && (
        <p
          className="type-body-sm text-text-secondary"
          data-testid="summary-health-empty"
        >
          Todavía no hay actividad en los últimos {days} días. Cuando las
          usuarias empiecen a usar Lila, vas a ver las métricas acá.
        </p>
      )}
      <div className="grid grid-cols-1 gap-x-4 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiInformative
          testId="kpi-new-users"
          label="Usuarias nuevas"
          definition="Cuentas creadas dentro del rango elegido."
          value={formatCount(stats.newUsers.total)}
          variationUnavailable
          note={`Registradas en los últimos ${days} días`}
        />
        <KpiInformative
          testId="kpi-active-users"
          label={`Activas · últimos ${days} días`}
          definition="Usuarias que escribieron a Lila o registraron un ciclo dentro del rango elegido."
          value={formatCount(stats.activeUsers.total)}
          variationUnavailable
          note="Escribieron o registraron ciclo"
        />
        <KpiInformative
          testId="kpi-activation"
          label="Tasa de activación"
          definition="Del total de cuentas registradas en el rango, el porcentaje que terminó el onboarding."
          value={shareValue(activation)}
          variationUnavailable
          note={shareNote(activation, "se activaron")}
        />
        <KpiInformative
          testId="kpi-retention"
          label="Retención D30"
          definition="De las usuarias que se registraron en el rango, el porcentaje que volvió después de registrarse. El backend no la mide a un día fijo."
          value={shareValue(retention)}
          variationUnavailable
          note={shareNote(retention, "volvieron")}
        />
        <KpiInformative
          testId="kpi-mrr"
          label="MRR"
          definition="Ingreso mensual recurrente: suma del precio de las suscripciones activas, sin contar pruebas dadas por el equipo. Es una foto de hoy, no depende del rango."
          value={formatCurrency(stats.subscriptions.mrrInCents)}
          variationUnavailable
          note={`${formatCount(activeSubscriptions)} ${activeSubscriptions === 1 ? "suscriptora activa" : "suscriptoras activas"}`}
        />
      </div>
    </SummarySection>
  );
}
