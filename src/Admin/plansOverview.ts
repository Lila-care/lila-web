import type { DashboardStatsDto } from "@/api/dashboard";
import type { PlanDto } from "@/api/plans";
import type { DashboardUserListItemDto } from "@/api/users";
import { FREE_PLAN_LABEL, INVITED_PLAN_LABEL } from "@/Admin/usersFormat";

export interface SubscriptionOverview {
  stats: DashboardStatsDto;
  // Users with an active courtesy subscription.
  invited: DashboardUserListItemDto[];
}

export interface UserCounts {
  free: number;
  invited: number;
  // Active subscriptions that are actually paid (courtesy ones excluded).
  paid: number;
  total: number;
  forPlan: (planId: string) => number;
}

// The API counts courtesy subscriptions inside the active ones, so they are subtracted from
// each paid plan to avoid showing the same user twice. Free = total − every active one.
export function countUsers({
  stats,
  invited,
}: SubscriptionOverview): UserCounts {
  const { byStatus, byPlan } = stats.subscriptions;
  const invitedIn = (planId: string) =>
    invited.filter((user) => user.plan?.planId === planId).length;

  return {
    free: Math.max(0, stats.totalUsers - byStatus.active),
    invited: invited.length,
    paid: Math.max(0, byStatus.active - invited.length),
    total: stats.totalUsers,
    forPlan: (planId) => {
      const active = byPlan.find((p) => p.planId === planId)?.activeCount ?? 0;
      return Math.max(0, active - invitedIn(planId));
    },
  };
}

export interface MeterItem {
  id: string;
  label: string;
  count: number;
}

// Free, each paid plan that is on sale or still has subscribers, then Invited.
export function planDistribution(
  counts: UserCounts,
  plans: PlanDto[],
): MeterItem[] {
  const paidPlans = plans
    .filter((plan) => plan.amountInCents > 0)
    .map((plan) => ({
      id: plan.planId,
      label: plan.name,
      count: counts.forPlan(plan.planId),
      onSale: plan.status === "active",
    }))
    .filter((item) => item.onSale || item.count > 0)
    .map(({ id, label, count }) => ({ id, label, count }));

  return [
    { id: "free", label: FREE_PLAN_LABEL, count: counts.free },
    ...paidPlans,
    { id: "invited", label: INVITED_PLAN_LABEL, count: counts.invited },
  ];
}
