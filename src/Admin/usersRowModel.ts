import type { DashboardUserListItemDto, SubscriptionStatus } from "@/api/users";
import { formatRelativeDate, formatShortDate } from "@/Admin/dashboardFormat";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_BELOW_DAYS = 7;
const AT_RISK_UP_TO_DAYS = 30;

// State shown in the ESTADO column. Account facts win (a failed payment, an unconfirmed email,
// an onboarding in progress); otherwise it is read from `lastActivityAt`: <7 days active,
// 7–30 at risk, more than 30 days (or no activity recorded at all) inactive.
export function rowStatus(
  user: DashboardUserListItemDto,
  now: number = Date.now(),
): StatusVariant {
  if (user.subscriptionStatus === "past_due") return "past_due";
  if (user.stage === "unconfirmed") return "unconfirmed";
  if (user.stage === "onboarding_in_progress") return "onboarding";
  if (!user.lastActivityAt) return "inactive";
  const days = (now - new Date(user.lastActivityAt).getTime()) / DAY_MS;
  if (days < ACTIVE_BELOW_DAYS) return "active";
  return days <= AT_RISK_UP_TO_DAYS ? "at_risk" : "inactive";
}

const ONBOARDING_SEGMENTS = 4;

export interface OnboardingProgress {
  filled: number;
  segments: number;
  label: string;
}

// The Figma row draws 4 dashes ("4 de 4"); the real form has N questions (18 today), so the
// dashes show the progress in quarters and the text keeps the real "7 de 18".
export function describeOnboardingProgress(
  user: DashboardUserListItemDto,
): OnboardingProgress {
  const segments = ONBOARDING_SEGMENTS;
  if (user.stage === "onboarding_completed" || user.stage === "subscribed") {
    return { filled: segments, segments, label: "Completo" };
  }
  if (!user.onboarding || user.onboarding.totalQuestions <= 0) {
    return { filled: 0, segments, label: "Sin empezar" };
  }
  const { currentQuestionIndex, totalQuestions } = user.onboarding;
  const done = Math.min(Math.max(currentQuestionIndex, 0), totalQuestions);
  const quarters = Math.floor((done / totalQuestions) * segments);
  return {
    filled: done > 0 ? Math.max(quarters, 1) : 0,
    segments,
    label: `${done} de ${totalQuestions}`,
  };
}

// The list item has the subscription status, not the plan name (that is in the detail).
const SUBSCRIPTION_SUBTITLE: Record<SubscriptionStatus, string> = {
  active: "Suscripción activa",
  past_due: "Pago vencido",
  canceled: "Suscripción cancelada",
  none: "Sin suscripción",
};

export function describeRowSubtitle(user: DashboardUserListItemDto): string {
  return `${SUBSCRIPTION_SUBTITLE[user.subscriptionStatus]} · desde el ${formatShortDate(user.createdAt)}`;
}

// "hace 5 días": the relative formatter switches to months at 30 days, but the states are
// defined in days (+30), so past a month the day count is kept.
export function describeLastActivity(
  iso: string | null,
  now: number = Date.now(),
): string | null {
  if (!iso) return null;
  const days = Math.floor((now - new Date(iso).getTime()) / DAY_MS);
  return days >= AT_RISK_UP_TO_DAYS ? `hace ${days} días` : formatRelativeDate(iso);
}
