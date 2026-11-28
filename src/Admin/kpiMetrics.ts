import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";

export interface KpiDelta {
  trend: "up" | "down" | "flat";
  // Magnitude without sign: "18 %", "3 pts".
  text: string;
}

export interface Kpi {
  id: "new-users" | "active-users" | "retention";
  label: string;
  value: string;
  // null = no base in the previous period to compare against.
  delta: KpiDelta | null;
}

function toDelta(change: number, unit: string): KpiDelta {
  const trend = change === 0 ? "flat" : change > 0 ? "up" : "down";
  return { trend, text: `${formatCount(Math.abs(change))}\u00a0${unit}` };
}

// Relative change of a count; undefined growth from zero has no delta.
function countDelta(current: number, previous: number): KpiDelta | null {
  if (previous === 0) return null;
  return toDelta(Math.round(((current - previous) / previous) * 100), "%");
}

// Retention is already a ratio, so it changes in percentage points.
function retentionDelta(
  current: number,
  previous: number | null,
): KpiDelta | null {
  if (previous === null) return null;
  return toDelta(Math.round(current * 100) - Math.round(previous * 100), "pts");
}

export function buildKpis(stats: DashboardStatsDto): Kpi[] {
  const { newUsers, activeUsers, retention, previous, range } = stats;
  const hasCohort = retention.newUsersInRange > 0;
  return [
    {
      id: "new-users",
      label: "Nuevas usuarias",
      value: formatCount(newUsers.total),
      delta: countDelta(newUsers.total, previous.newUsers),
    },
    {
      id: "active-users",
      label: "Usuarias activas",
      value: formatCount(activeUsers.total),
      delta: countDelta(activeUsers.total, previous.activeUsers),
    },
    {
      id: "retention",
      label: `Retención a ${range.days} días`,
      value: hasCohort ? formatPercent(retention.rate) : "—",
      delta: hasCohort
        ? retentionDelta(retention.rate, previous.retentionRate)
        : null,
    },
  ];
}
