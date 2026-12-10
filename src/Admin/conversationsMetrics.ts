import type { DashboardStatsDto } from "@/api/dashboard";
import { share, type CohortShare } from "@/Admin/summaryMetrics";

// Accounts registered in the range that already had a first conversation; null when nobody
// registered (a "0 %" there would be a made-up number).
export function chatUsageShare(stats: DashboardStatsDto): CohortShare | null {
  return share(stats.funnel.firstConversation, stats.funnel.registered);
}

// The single "nothing happened in the range" condition of Conversaciones: no conversation and
// nobody whose first conversation falls in it. Every block that has an empty view uses it.
export function hasNoConversations(stats: DashboardStatsDto): boolean {
  return (
    stats.conversations.total === 0 && stats.funnel.firstConversation === 0
  );
}
