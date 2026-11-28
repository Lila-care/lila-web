import type { PlanRow } from "@/Admin/usePlans";
import type { UserCounts } from "@/Admin/plansOverview";
import { describePlanBilling, describePlanPrice } from "@/Admin/plansFormat";
import { formatCurrency } from "@/Admin/dashboardFormat";
import { FREE_PLAN_LABEL, INVITED_PLAN_LABEL } from "@/Admin/usersFormat";

export interface PlanTableRow {
  id: string;
  name: string;
  price: string;
  billing: string;
  // null while the user counts are unavailable.
  users: number | null;
  active: boolean;
  // Only catalog plans can be edited; the synthetic rows have no plan behind them.
  plan: PlanRow | null;
}

// The catalog's free plan if there is one: that row carries the Free users.
function findFreePlanId(plans: PlanRow[]): string | undefined {
  const free = plans.filter((plan) => plan.amountInCents === 0);
  return (free.find((plan) => plan.status === "active") ?? free[0])?.planId;
}

function usersOfPlan(
  plan: PlanRow,
  counts: UserCounts | null,
  freePlanId: string | undefined,
): number | null {
  if (!counts) return null;
  if (plan.planId === freePlanId) return counts.free;
  return plan.amountInCents === 0 ? 0 : counts.forPlan(plan.planId);
}

function syntheticRow(
  row: Pick<PlanTableRow, "id" | "name" | "price" | "billing" | "users">,
): PlanTableRow {
  return { ...row, active: true, plan: null };
}

// Free first, paid plans by price, then the courtesy invitations.
export function buildPlanRows(
  plans: PlanRow[],
  counts: UserCounts | null,
): PlanTableRow[] {
  const freePlanId = findFreePlanId(plans);
  const catalog = [...plans]
    .sort((a, b) => a.amountInCents - b.amountInCents)
    .map((plan) => ({
      id: plan.planId,
      name: plan.name,
      price: describePlanPrice(plan.amountInCents, plan.intervalDays),
      billing: describePlanBilling(plan.amountInCents, plan.intervalDays),
      users: usersOfPlan(plan, counts, freePlanId),
      active: plan.status === "active",
      plan,
    }));
  const free = syntheticRow({
    id: "free",
    name: FREE_PLAN_LABEL,
    price: formatCurrency(0),
    billing: describePlanBilling(0, null),
    users: counts?.free ?? null,
  });
  // The trial length is chosen per invitation, so no duration is shown here.
  const invited = syntheticRow({
    id: "invited",
    name: INVITED_PLAN_LABEL,
    price: "Sin costo",
    billing: "Por invitación, sin renovación",
    users: counts?.invited ?? null,
  });

  return [...(freePlanId ? [] : [free]), ...catalog, invited];
}
