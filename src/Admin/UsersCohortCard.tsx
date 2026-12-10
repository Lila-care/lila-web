import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { retentionShare } from "@/Admin/summaryMetrics";

// Figma "Retención por cohorte" (1215:177): a matrix of weekly cohorts by week since signup.
// The BE only returns the range total (`stats.retention`), not the weekly matrix, so the
// card says so explicitly and shows the aggregate it does have.
export function UsersCohortCard({ stats }: { stats: DashboardStatsDto }) {
  const share = retentionShare(stats);
  return (
    <SummaryCard
      id="users-cohort-title"
      title="Retención por cohorte"
      subtitle="% de cada grupo de registro que volvió a hacer una acción con valor · más oscuro = más retención"
      testId="users-cohort"
    >
      <div
        className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-default px-4 py-10 text-center"
        data-testid="users-cohort-empty"
      >
        <MissingValue label="No disponible aún" />
        <p className="type-body-sm max-w-xl text-text-secondary">
          La API todavía no entrega la retención semana a semana por cohorte de registro.
        </p>
      </div>
      <p className="type-body-sm text-text-secondary" data-testid="users-cohort-aggregate">
        En los últimos {stats.range.days} días:{" "}
        {share ? (
          <>
            {formatCount(share.part)} de {formatCount(share.total)} nuevas usuarias volvieron (
            {formatPercent(share.ratio)}).
          </>
        ) : (
          <>no hubo registros nuevos, así que no hay porcentaje (—).</>
        )}
      </p>
    </SummaryCard>
  );
}
