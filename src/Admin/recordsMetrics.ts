import type { DailyCount, DashboardStatsDto } from "@/api/dashboard";
import { share, type CohortShare } from "@/Admin/summaryMetrics";

export interface WeekBucket {
  // Monday of the week, "YYYY-MM-DD".
  start: string;
  count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function mondayOf(dateStr: string): string {
  const [year, month, day] = dateStr.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const sinceMonday = (date.getUTCDay() + 6) % 7;
  return new Date(date.getTime() - sinceMonday * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

// Adds up the daily counts of each Monday-to-Sunday week. Only weeks that have at least one
// day in `byDay` exist: no empty week is invented, and the sum of the buckets is always the
// sum of the days. The weeks at the ends of the range may be partial.
export function groupByWeek(byDay: DailyCount[]): WeekBucket[] {
  const totals = new Map<string, number>();
  for (const { date, count } of byDay) {
    const start = mondayOf(date);
    totals.set(start, (totals.get(start) ?? 0) + count);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([start, count]) => ({ start, count }));
}

// Accounts registered in the range that already logged a first cycle; null when nobody
// registered (a "0 %" there would be a made-up number).
export function cycleCoverageShare(
  stats: DashboardStatsDto,
): CohortShare | null {
  return share(stats.funnel.firstCycleReport, stats.funnel.registered);
}
