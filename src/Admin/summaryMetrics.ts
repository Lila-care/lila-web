import type { DashboardStatsDto } from "@/api/dashboard";
import type { AttentionReason } from "@/api/users";
import { formatCount } from "@/Admin/dashboardFormat";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

// A share of a cohort, or null when the cohort is empty (a "0 %" would be a made-up number).
export interface CohortShare {
  ratio: number;
  part: number;
  total: number;
}

export function share(part: number, total: number): CohortShare | null {
  return total > 0 ? { ratio: part / total, part, total } : null;
}

// Activation = registered accounts that finished onboarding (funnel is "reached" counts).
export function activationShare(stats: DashboardStatsDto): CohortShare | null {
  return share(stats.funnel.onboardingCompleted, stats.funnel.registered);
}

// Free -> paid = registered accounts that hold an active subscription today.
export function conversionShare(stats: DashboardStatsDto): CohortShare | null {
  return share(stats.funnel.activeSubscription, stats.funnel.registered);
}

// Shared by the Resumen and Planes y pagos: both show the same MRR, so they say the same thing.
export const MRR_DEFINITION =
  "Ingreso mensual recurrente: suma del precio de las suscripciones activas, sin contar pruebas dadas por el equipo. Es una foto de hoy, no depende del rango.";

export function describeActiveSubscribers(count: number): string {
  return `${formatCount(count)} ${count === 1 ? "suscriptora activa" : "suscriptoras activas"}`;
}

export function retentionShare(stats: DashboardStatsDto): CohortShare | null {
  const { returned, newUsersInRange, rate } = stats.retention;
  return newUsersInRange > 0
    ? { ratio: rate, part: returned, total: newUsersInRange }
    : null;
}

export const ATTENTION_STATUS: Record<AttentionReason, StatusVariant> = {
  unconfirmed_email: "unconfirmed",
  onboarding_stalled: "onboarding",
  checkout_abandoned: "at_risk",
  past_due: "past_due",
  inactive_24h: "at_risk",
};
