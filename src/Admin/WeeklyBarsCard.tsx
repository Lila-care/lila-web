import { formatCount, formatDayMonth } from "@/Admin/dashboardFormat";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { groupByWeek } from "@/Admin/weekBuckets";
import type { DailyCount } from "@/api/dashboard";

const CHART_HEIGHT_CLASS = "h-40";

interface WeeklyBarsCardProps {
  title: string;
  subtitle: string;
  // `<prefix>` is the card; `-bars`, `-empty` and `-short-range` hang from it and the heading
  // id is `<prefix>-title`. `weekTestId` marks each bar.
  testIdPrefix: string;
  weekTestId: string;
  byDay: DailyCount[];
  total: number;
  days: number;
  // "registros" / "conversaciones": read by screen readers on every bar and in the empty copy.
  unit: { one: string; other: string };
  emptyText: string;
}

// A bar chart of the daily counts of the range added up per Monday-to-Sunday week. A 7-day
// range spans at most two partial weeks, so it does not draw a chart that would only be two
// stumps.
export function WeeklyBarsCard({
  title,
  subtitle,
  testIdPrefix,
  weekTestId,
  byDay,
  total,
  days,
  unit,
  emptyText,
}: WeeklyBarsCardProps) {
  const weeks = groupByWeek(byDay);
  const max = Math.max(...weeks.map((week) => week.count), 0);

  return (
    <SummaryCard
      id={`${testIdPrefix}-title`}
      title={title}
      subtitle={subtitle}
      testId={testIdPrefix}
    >
      {total === 0 || max === 0 ? (
        <p
          className="type-body-md py-6 text-text-secondary"
          data-testid={`${testIdPrefix}-empty`}
        >
          {emptyText}
        </p>
      ) : weeks.length < 2 ? (
        <p
          className="type-body-md py-6 text-text-secondary"
          data-testid={`${testIdPrefix}-short-range`}
        >
          Con {days} días no alcanza para comparar semanas. Elegí 30 o 90 días.
        </p>
      ) : (
        <>
          <ul
            aria-label={title}
            className="flex min-w-0 gap-2 overflow-x-auto pb-1"
            data-testid={`${testIdPrefix}-bars`}
          >
            {weeks.map((week, index) => (
              <li
                key={week.start}
                className="flex min-w-10 flex-1 flex-col items-center justify-end gap-2 pt-5"
                data-testid={weekTestId}
              >
                <div
                  className={`relative flex w-full items-end ${CHART_HEIGHT_CLASS}`}
                >
                  <span
                    aria-hidden="true"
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
                  <span aria-hidden="true">{formatDayMonth(week.start)}</span>
                  <span className="sr-only">
                    Semana del {formatDayMonth(week.start)}:{" "}
                    {formatCount(week.count)}{" "}
                    {week.count === 1 ? unit.one : unit.other}
                  </span>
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
