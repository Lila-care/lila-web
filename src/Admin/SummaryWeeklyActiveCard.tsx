import type { DashboardStatsDto } from "@/api/dashboard";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";

// The BE returns one `activeUsers.total` for the whole range and no per-week series, so there
// is nothing honest to chart yet. The card keeps its place and title so the gap is visible.
export function SummaryWeeklyActiveCard({ stats }: { stats: DashboardStatsDto }) {
  return (
    <SummaryCard
      id="summary-weekly-title"
      title="Usuarias activas por semana"
      subtitle="Activa = registró ciclo o síntomas, escribió en el diario, habló con Lila o leyó un artículo"
      testId="summary-weekly"
    >
      <div
        className="flex min-h-48 flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-default px-4 py-8 text-center"
        data-testid="summary-weekly-missing"
      >
        {stats.activeUsers.total === 0 && (
          <p
            className="type-body-md text-text-primary"
            data-testid="summary-weekly-empty"
          >
            Nadie estuvo activa en los últimos {stats.range.days} días.
          </p>
        )}
        <MissingValue label="No disponible aún" />
        <p className="type-body-sm text-text-muted">
          El backend todavía no entrega la serie semanal de usuarias activas.
        </p>
      </div>
    </SummaryCard>
  );
}
