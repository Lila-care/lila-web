import { fetchPlans, type PlanDto } from "@/api/plans";
import { useAdminResource } from "@/Admin/useAdminResource";

async function loadPaidPlans(
  token: string,
  signal: AbortSignal,
): Promise<PlanDto[]> {
  const plans = await fetchPlans(token, signal);
  return plans.filter((plan) => plan.amountInCents > 0);
}

// Paid plans offered in the Usuarias "Plan" filter. If the catalog fails to load the filter
// still offers Free and Invited, so the error is not surfaced.
export function usePlanOptions(): PlanDto[] {
  const { data } = useAdminResource(loadPaidPlans, "plans unavailable");
  return data ?? [];
}
