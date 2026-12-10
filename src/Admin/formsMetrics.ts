import type { DashboardStatsDto } from "@/api/dashboard";
import type { LilaForm } from "@/api/forms";
import { share, type CohortShare } from "@/Admin/summaryMetrics";

// Onboarding is the only form the BE measures: accounts registered in the range that finished
// it, over those that started it. Null when nobody started it (a "0 %" would be made up).
export function onboardingCompletionShare(
  stats: DashboardStatsDto,
): CohortShare | null {
  return share(stats.funnel.onboardingCompleted, stats.funnel.onboardingStarted);
}

// "Formularios activos" = forms whose status is "live" (Publicado) right now.
export function liveForms(forms: LilaForm[]): LilaForm[] {
  return forms.filter((form) => form.status === "live");
}
