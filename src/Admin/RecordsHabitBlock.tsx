import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { RECORDS_BLOCK_TITLES } from "@/Admin/recordsBlockKeys";
import { SummarySection } from "@/Admin/SummaryLayout";
import { cycleCoverageShare } from "@/Admin/recordsMetrics";

const UNAVAILABLE_LABEL = "No disponible aún";

function hasNoCycleRecords(stats: DashboardStatsDto): boolean {
  return stats.cycleReports.total === 0 && stats.funnel.firstCycleReport === 0;
}

// "Hábito de registro": three read-only KPIs and the (informative) "No registraron su periodo"
// card. Only the coverage KPI has data in the BE; the rest say so instead of drawing numbers.
export function RecordsHabitBlock({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  const coverage = cycleCoverageShare(stats);

  return (
    <SummarySection
      id="records-habit-title"
      title={RECORDS_BLOCK_TITLES.habit}
      subtitle={`Últimos ${days} días`}
      testId="records-habit"
    >
      {hasNoCycleRecords(stats) && (
        <p
          className="type-body-sm text-text-secondary"
          data-testid="records-habit-empty"
        >
          Nadie registró un ciclo en los últimos {days} días. Cuando las
          usuarias empiecen a registrar, vas a ver el hábito acá.
        </p>
      )}
      <div className="grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_17.5rem]">
        <KpiInformative
          testId="kpi-cycle-coverage"
          label="Con ciclo registrado"
          definition="Del total de cuentas registradas en el rango elegido, las que ya registraron al menos un ciclo. No incluye a las usuarias registradas antes del rango."
          value={coverage ? formatPercent(coverage.ratio) : <MissingValue />}
          variationUnavailable
          note={
            coverage
              ? `${formatCount(coverage.part)} de ${formatCount(coverage.total)} usuarias`
              : `Nadie se registró en los últimos ${days} días`
          }
        />
        <KpiInformative
          testId="kpi-records-per-user"
          label="Registros por usuaria al mes"
          definition="Registros de ciclo, síntomas y estado de ánimo, divididos entre las usuarias que registran, por mes. El backend todavía no entrega cuántas usuarias distintas registraron en el rango."
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          variationUnavailable
          note="Solo usuarias que registran"
        />
        <KpiInformative
          testId="kpi-complete-records"
          label="Registros completos"
          definition="Porcentaje de registros que traen el periodo y los síntomas en el mismo día. El backend todavía no distingue registros completos de incompletos."
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          variationUnavailable
          note="Periodo + síntomas en el mismo día"
        />
        <KpiNavigable
          testId="kpi-missed-period"
          status="at_risk"
          label="No registraron su periodo"
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          description="Les tocaba según su ciclo y no lo hicieron"
          destinationLabel="Ver usuarias"
          href={null}
          fluid
        />
      </div>
    </SummarySection>
  );
}
