import type { DashboardStatsDto } from "@/api/dashboard";
import { share, type CohortShare } from "@/Admin/summaryMetrics";

// Accounts registered in the range that already logged a first cycle; null when nobody
// registered (a "0 %" there would be a made-up number).
export function cycleCoverageShare(
  stats: DashboardStatsDto,
): CohortShare | null {
  return share(stats.funnel.firstCycleReport, stats.funnel.registered);
}
