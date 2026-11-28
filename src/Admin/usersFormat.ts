import type {
  AccountStatus,
  AuthProvider,
  DashboardUserListItemDto,
  SubscriptionStatus,
  TimelineMilestoneKey,
  UserStage,
} from "@/api/users";
import type { StageMarkerVariant } from "@/Admin/ledger/StageMarker";
import type { DotTone } from "@/Admin/ledger/dotTone";

// All BE enums are shown as Spanish copy — a raw enum value never reaches the UI.

export const USER_STAGES: UserStage[] = [
  "unconfirmed",
  "no_onboarding",
  "onboarding_in_progress",
  "onboarding_completed",
  "subscribed",
];

// Short labels for the stage filter; rows use `describeStage` (more specific).
export const STAGE_FILTER_LABELS: Record<UserStage, string> = {
  unconfirmed: "Sin confirmar correo",
  no_onboarding: "Sin onboarding",
  onboarding_in_progress: "Onboarding en curso",
  onboarding_completed: "Onboarding completo",
  subscribed: "Con plan",
};

// Figma StageMarker: ring for the two "nothing yet" stages (the label tells them apart).
export const STAGE_MARKERS: Record<UserStage, StageMarkerVariant> = {
  unconfirmed: "ring",
  no_onboarding: "ring",
  onboarding_in_progress: "half",
  onboarding_completed: "filled",
  subscribed: "teal",
};

// What the admin reads as the user's stage: the BE stage refined by the subscription state
// and, for accounts without onboarding, by whether they ever did anything.
export function describeStage(user: DashboardUserListItemDto): string {
  if (user.subscriptionStatus === "past_due") return "Pago vencido";
  switch (user.stage) {
    case "subscribed":
      return "Activa";
    case "onboarding_in_progress":
      return user.onboarding
        ? `Onboarding en pregunta ${user.onboarding.currentQuestionIndex} de ${user.onboarding.totalQuestions}`
        : STAGE_FILTER_LABELS.onboarding_in_progress;
    case "no_onboarding":
      return user.lastActivityAt
        ? STAGE_FILTER_LABELS.no_onboarding
        : "Sin actividad desde el registro";
    default:
      return STAGE_FILTER_LABELS[user.stage];
  }
}

export function stageTone(user: DashboardUserListItemDto): DotTone {
  if (user.subscriptionStatus === "past_due") return "warning";
  if (user.stage === "subscribed") return "success";
  if (user.stage === "onboarding_in_progress") return "warning";
  if (user.stage === "onboarding_completed") return "secondary";
  return "neutral";
}

export const FREE_PLAN_LABEL = "Free";
export const INVITED_PLAN_LABEL = "Invited (cortesía)";

export function describeUserPlan(user: DashboardUserListItemDto): string {
  if (user.isInvited) return INVITED_PLAN_LABEL;
  return user.plan?.name ?? FREE_PLAN_LABEL;
}

export function describeUserEmail(user: DashboardUserListItemDto): string {
  return user.email ?? "Sin email";
}

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  unconfirmed: "Sin confirmar",
  confirmed: "Confirmada",
  force_change_password: "Debe cambiar contraseña",
};

export const PROVIDER_LABELS: Record<AuthProvider, string> = {
  google: "Google",
  password: "contraseña",
};

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  active: "Activa",
  past_due: "Pago vencido",
  canceled: "Cancelada",
  none: "Sin suscripción",
};

// The BE doesn't flag typos: an unconfirmed account whose email ends in ".con" is almost
// certainly a mistyped ".com" (the only typo the product asked to surface).
export function looksLikeEmailTypo(user: DashboardUserListItemDto): boolean {
  return user.accountStatus === "unconfirmed" && !!user.email?.endsWith(".con");
}

export const EMAIL_TYPO_HINT = "¿posible error de tipeo?";

// "Se detuvo acá" only makes sense inside the onboarding funnel; for later milestones a missing
// one is just "Aún no" (a user with no payment attempt didn't "stop" anywhere).
const HIGHLIGHTABLE_MILESTONES: TimelineMilestoneKey[] = [
  "confirmed",
  "onboarding_started",
  "onboarding_question_reached",
  "onboarding_completed",
];

export function isStoppedHighlight(
  key: TimelineMilestoneKey,
  stoppedAt: TimelineMilestoneKey | null,
): boolean {
  return key === stoppedAt && HIGHLIGHTABLE_MILESTONES.includes(key);
}

export const MILESTONE_LABELS: Record<TimelineMilestoneKey, string> = {
  registered: "Registrada",
  confirmed: "Cuenta confirmada",
  onboarding_started: "Onboarding iniciado",
  onboarding_question_reached: "Pregunta alcanzada",
  onboarding_completed: "Onboarding completo",
  first_cycle_report: "Primer reporte de ciclo",
  first_conversation: "Primera conversación con Lila",
  checkout_attempt: "Intento de pago",
  subscription: "Suscripción activa",
};

// "7/18" → "Pregunta 7 de 18 alcanzada".
export function describeMilestone(
  key: TimelineMilestoneKey,
  detail?: string,
): string {
  if (key === "onboarding_question_reached" && detail) {
    const [current, total] = detail.split("/");
    if (current && total) return `Pregunta ${current} de ${total} alcanzada`;
  }
  return MILESTONE_LABELS[key];
}

// Registered users who never finished onboarding have no profile yet.
export function hasPendingOnboarding(stage: UserStage): boolean {
  return (
    stage === "unconfirmed" ||
    stage === "no_onboarding" ||
    stage === "onboarding_in_progress"
  );
}

// Panel meta: "Sin tiers aún" while the profile has none, else the tiers joined.
export function describeTiers(tiers: string[]): string {
  return tiers.length === 0 ? "Sin tiers aún" : tiers.join(", ");
}
