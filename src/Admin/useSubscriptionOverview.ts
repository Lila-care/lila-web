import { getDashboardStats } from "@/api/dashboard";
import { fetchUsersExport } from "@/api/users";
import { useAdminResource } from "@/Admin/useAdminResource";
import type { SubscriptionOverview } from "@/Admin/plansOverview";

// The subscription figures are "as of today": the stats range does not scope them.
const STATS_RANGE_DAYS = 30;

async function loadOverview(
  token: string,
  signal: AbortSignal,
): Promise<SubscriptionOverview> {
  const [stats, invited] = await Promise.all([
    getDashboardStats(token, STATS_RANGE_DAYS, signal),
    fetchUsersExport(token, { plan: "invited" }, signal),
  ]);
  return { stats, invited };
}

export function useSubscriptionOverview() {
  return useAdminResource(loadOverview, "No pudimos cargar las suscripciones.");
}
