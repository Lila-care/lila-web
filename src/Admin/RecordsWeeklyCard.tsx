import type { DashboardStatsDto } from "@/api/dashboard";
import { RECORDS_BLOCK_TITLES } from "@/Admin/recordsBlockKeys";
import { WeeklyBarsCard } from "@/Admin/WeeklyBarsCard";

// "Registros por semana": the daily cycle reports of the range added up per week.
export function RecordsWeeklyCard({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  return (
    <WeeklyBarsCard
      title={RECORDS_BLOCK_TITLES.weekly}
      subtitle="Registros de ciclo por semana (de lunes a domingo)"
      testIdPrefix="records-weekly"
      weekTestId="records-week"
      byDay={stats.cycleReports.byDay}
      total={stats.cycleReports.total}
      days={days}
      unit={{ one: "registro", other: "registros" }}
      emptyText={`Nadie registró un ciclo en los últimos ${days} días.`}
    />
  );
}
