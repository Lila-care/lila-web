import type { DashboardUserDetailDto } from "@/api/users";
import { formatCurrency, formatRelativeDate, formatShortDate } from "@/Admin/dashboardFormat";
import { EMAIL_TYPO_HINT, looksLikeEmailTypo } from "@/Admin/usersFormat";

// The ficha's alert ("Por qué está en «Requieren atención»"). The BE sends ONE
// `attentionReason` (its own precedence), but the ficha has the data to see several reasons at
// once, so it derives them and shows the highest by the product's order (KAN-224 AC-4):
// Pago vencido > Onboarding detenido > Correo sin confirmar > Premium inactiva. The
// reasons the product order does not name (pago abandonado, 24 h, En riesgo = Figma 04) go last.

export type DetailAlertKind =
  | "past_due"
  | "onboarding_stalled"
  | "unconfirmed_email"
  | "premium_inactive"
  | "checkout_abandoned"
  | "inactive_24h"
  | "at_risk";

export const ALERT_PRIORITY: DetailAlertKind[] = [
  "past_due",
  "onboarding_stalled",
  "unconfirmed_email",
  "premium_inactive",
  "checkout_abandoned",
  "inactive_24h",
  "at_risk",
];

export type DetailAlertTone = "danger" | "warning" | "info" | "muted";

export interface DetailAlert {
  kind: DetailAlertKind;
  tone: DetailAlertTone;
  // Not every reason is confirmed to be in "Requieren atención" (En riesgo is not): it gets a
  // neutral title.
  title: string;
  body: string;
  // True when `body` already carries the email-typo hint (the ficha tags it for assistive tech
  // and tests).
  mentionsTypo: boolean;
  actionLabel: string;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
// Same thresholds as ms-lila's `attentionReasonOf` (user-snapshot.ts), so a reason the BE could
// not report (it only reports the first that matches) is still found here.
const UNCONFIRMED_GRACE_MS = HOUR_MS;
const ONBOARDING_STALLED_AFTER_MS = 24 * HOUR_MS;
// Same cut as the "Inactiva" state of the lists: more than 30 days without activity.
const PREMIUM_INACTIVE_AFTER_DAYS = 30;
const RECENT_ACTIVITY_DAYS = 7;
// "En riesgo" in the lists: 7 to 30 days without activity.
const AT_RISK_FROM_DAYS = 7;

export const ATTENTION_TITLE = "Por qué está en “Requieren atención”";
export const SITUATION_TITLE = "Situación de la usuaria";

const TONES: Record<DetailAlertKind, DetailAlertTone> = {
  past_due: "danger",
  onboarding_stalled: "warning",
  unconfirmed_email: "info",
  premium_inactive: "muted",
  checkout_abandoned: "warning",
  inactive_24h: "muted",
  at_risk: "warning",
};

function olderThan(iso: string | null | undefined, ms: number, now: number): boolean {
  return !!iso && now - Date.parse(iso) >= ms;
}

function daysSince(iso: string, now: number): number {
  return Math.floor((now - Date.parse(iso)) / DAY_MS);
}

function planName(user: DashboardUserDetailDto): string {
  return user.summary.plan?.name ?? "su plan";
}

export function detectAlertKinds(
  user: DashboardUserDetailDto,
  now: number = Date.now(),
): Set<DetailAlertKind> {
  const kinds = new Set<DetailAlertKind>();
  const reason = user.attentionReason;

  if (user.subscriptionStatus === "past_due") kinds.add("past_due");

  const stalled =
    user.stage === "onboarding_in_progress" &&
    olderThan(user.onboarding?.updatedAt, ONBOARDING_STALLED_AFTER_MS, now);
  if (stalled || reason === "onboarding_stalled") kinds.add("onboarding_stalled");

  const unconfirmed =
    user.accountStatus === "unconfirmed" &&
    olderThan(user.createdAt, UNCONFIRMED_GRACE_MS, now);
  if (unconfirmed || reason === "unconfirmed_email") kinds.add("unconfirmed_email");

  const paysButIdle =
    user.subscriptionStatus === "active" &&
    (!user.lastActivityAt ||
      daysSince(user.lastActivityAt, now) > PREMIUM_INACTIVE_AFTER_DAYS);
  if (paysButIdle) kinds.add("premium_inactive");

  const finishedOnboarding =
    user.stage === "onboarding_completed" || user.stage === "subscribed";
  const idleDays = user.lastActivityAt ? daysSince(user.lastActivityAt, now) : null;
  if (
    finishedOnboarding &&
    idleDays !== null &&
    idleDays >= AT_RISK_FROM_DAYS &&
    idleDays <= PREMIUM_INACTIVE_AFTER_DAYS
  ) {
    kinds.add("at_risk");
  }

  if (reason === "checkout_abandoned") kinds.add("checkout_abandoned");
  if (reason === "inactive_24h") kinds.add("inactive_24h");
  return kinds;
}

function pastDueBody(user: DashboardUserDetailDto, now: number): string {
  const parts = [`Su renovación de ${planName(user)} no se procesó.`];
  const { lastPayment } = user.summary;
  if (lastPayment) {
    parts.push(
      `Su último pago fue de ${formatCurrency(lastPayment.amountInCents)} el ${formatShortDate(lastPayment.paidAt)}.`,
    );
  }
  const recent =
    !!user.lastActivityAt &&
    daysSince(user.lastActivityAt, now) < RECENT_ACTIVITY_DAYS;
  if (recent) {
    parts.push(
      "Sigue usando la app: es una usuaria activa que podemos perder por un problema de pago, no por falta de interés.",
    );
  }
  return parts.join(" ");
}

function stalledBody(user: DashboardUserDetailDto): string {
  const { onboarding } = user;
  if (!onboarding) return "Empezó el onboarding y no lo terminó.";
  return `Empezó el onboarding y se detuvo en la pregunta ${onboarding.currentQuestionIndex} de ${onboarding.totalQuestions}. Su última respuesta fue ${formatRelativeDate(onboarding.updatedAt)}.`;
}

function unconfirmedBody(user: DashboardUserDetailDto): string {
  if (looksLikeEmailTypo(user)) {
    return `Nunca confirmó su correo. La dirección termina en “.con” en vez de “.com” (${EMAIL_TYPO_HINT}), así que el correo de confirmación puede no haberle llegado.`;
  }
  return `Todavía no confirmó su correo. Se registró ${formatRelativeDate(user.createdAt)}.`;
}

function premiumInactiveBody(user: DashboardUserDetailDto, now: number): string {
  if (!user.lastActivityAt) {
    return `Paga ${planName(user)} pero no registra ninguna actividad en la app.`;
  }
  return `Paga ${planName(user)} pero lleva ${daysSince(user.lastActivityAt, now)} días sin actividad registrada.`;
}

function checkoutBody(user: DashboardUserDetailDto): string {
  const attempts = user.checkoutAttempts;
  const count = `${attempts} ${attempts === 1 ? "intento" : "intentos"}`;
  return `Abrió el pago pero no lo completó (${count}).`;
}

function atRiskBody(days: number): string {
  return `Completó el onboarding pero lleva ${days} días sin actividad registrada.`;
}

function stalledAction(user: DashboardUserDetailDto): string {
  const question = user.onboarding?.currentQuestionIndex;
  return question
    ? `Enviar ayuda con la pregunta ${question}`
    : "Enviar ayuda para terminar el onboarding";
}

function buildAlert(
  kind: DetailAlertKind,
  user: DashboardUserDetailDto,
  now: number,
): DetailAlert {
  const base = {
    kind,
    tone: TONES[kind],
    mentionsTypo: false,
    title: kind === "at_risk" ? SITUATION_TITLE : ATTENTION_TITLE,
  };
  switch (kind) {
    case "past_due":
      return { ...base, body: pastDueBody(user, now), actionLabel: "Enviar recordatorio de pago" };
    case "onboarding_stalled":
      return { ...base, body: stalledBody(user), actionLabel: stalledAction(user) };
    case "unconfirmed_email": {
      const typo = looksLikeEmailTypo(user);
      return {
        ...base,
        body: unconfirmedBody(user),
        mentionsTypo: typo,
        actionLabel: typo ? "Corregir correo y reenviar confirmación" : "Reenviar confirmación",
      };
    }
    case "premium_inactive":
      return { ...base, body: premiumInactiveBody(user, now), actionLabel: "Enviar mensaje de reactivación" };
    case "checkout_abandoned":
      return { ...base, body: checkoutBody(user), actionLabel: "Enviar recordatorio para completar el pago" };
    case "at_risk":
      return { ...base, body: atRiskBody(daysSince(user.lastActivityAt ?? user.createdAt, now)), actionLabel: "Enviar mensaje de bienvenida" };
    case "inactive_24h":
      return {
        ...base,
        body: "Se registró hace más de 24 h y todavía no hizo nada en la app.",
        actionLabel: "Enviar mensaje de bienvenida",
      };
  }
}

// null = no reason to be in "Requieren atención": the ficha shows no alert block.
export function pickAlert(
  user: DashboardUserDetailDto,
  now: number = Date.now(),
): DetailAlert | null {
  const kinds = detectAlertKinds(user, now);
  const kind = ALERT_PRIORITY.find((candidate) => kinds.has(candidate));
  return kind ? buildAlert(kind, user, now) : null;
}
