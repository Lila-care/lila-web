import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatDayMonth } from "@/Admin/dashboardFormat";
import { RECORDS_BLOCK_TITLES } from "@/Admin/recordsBlockKeys";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { groupByWeek } from "@/Admin/recordsMetrics";

const CHART_HEIGHT_CLASS = "h-40";

// "Registros por semana": the daily cycle reports of the range added up per week. A 7-day range
// spans at most two partial weeks, so it does not draw a chart that would only be two stumps.
export function RecordsWeeklyCard({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  const weeks = groupByWeek(stats.cycleReports.byDay);
  const max = Math.max(...weeks.map((week) => week.count), 0);

  return (
    <SummaryCard
      id="records-weekly-title"
      title={RECORDS_BLOCK_TITLES.weekly}
      subtitle="Registros de ciclo por semana (de lunes a domingo)"
      testId="records-weekly"
    >
      {stats.cycleReports.total === 0 || max === 0 ? (
        <p
          className="type-body-md py-6 text-text-secondary"
          data-testid="records-weekly-empty"
        >
          Nadie registró un ciclo en los últimos {days} días.
        </p>
      ) : weeks.length < 2 ? (
        <p
          className="type-body-md py-6 text-text-secondary"
          data-testid="records-weekly-short-range"
        >
          Con {days} días no alcanza para comparar semanas. Elegí 30 o 90 días.
        </p>
      ) : (
        <>
          <ul
            className="flex min-w-0 gap-2 overflow-x-auto pb-1"
            data-testid="records-weekly-bars"
          >
            {weeks.map((week, index) => (
              <li
                key={week.start}
                className="flex min-w-10 flex-1 flex-col items-center justify-end gap-2 pt-5"
                data-testid="records-week"
              >
                <div
                  className={`relative flex w-full items-end ${CHART_HEIGHT_CLASS}`}
                >
                  <span
                    className="type-body-sm absolute inset-x-0 mb-1 text-center text-text-secondary"
                    style={{ bottom: `${(week.count / max) * 100}%` }}
                  >
                    {formatCount(week.count)}
                  </span>
                  <div
                    aria-hidden="true"
                    className={`w-full rounded-t-sm ${index === weeks.length - 1 ? "bg-brand-primary" : "bg-brand-primary/30"}`}
                    style={{ height: `${(week.count / max) * 100}%` }}
                  />
                </div>
                <span className="type-body-sm text-text-muted">
                  <span className="sr-only">Semana del </span>
                  {formatDayMonth(week.start)}
                </span>
              </li>
            ))}
          </ul>
          <p className="type-body-sm text-text-muted">
            Cada barra empieza el lunes indicado. Las semanas de los extremos
            del rango pueden estar incompletas.
          </p>
        </>
      )}
    </SummaryCard>
  );
}
