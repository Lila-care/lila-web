import type {
  DashboardUserDetailDto,
  PaymentGateway,
  SubscriptionSource,
  TimelineMilestoneDto,
  TimelineMilestoneKey,
  UserPaymentDto,
  UserSubscriptionDetailDto,
} from "@/api/users";
import {
  ACCOUNT_STATUS_LABELS,
  describeUserPlan,
  EMAIL_TYPO_HINT,
  hasPendingOnboarding,
  looksLikeEmailTypo,
  PROVIDER_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/Admin/usersFormat";
import { formatCurrency, formatLastActivity } from "@/Admin/dashboardFormat";
import { formatBogotaDate } from "@/Admin/bogotaDate";
import { formatPaymentMethod } from "@/Admin/paymentsFormat";

// --- Profile ---

export function describeProfileMeta(user: DashboardUserDetailDto): string {
  const lastActivity = user.lastActivityAt
    ? `Última actividad ${formatLastActivity(user.lastActivityAt)}`
    : "Sin actividad";
  return [
    `Registrada el ${formatBogotaDate(user.createdAt)}`,
    `Ingresó con ${PROVIDER_LABELS[user.provider]}`,
    lastActivity,
  ].join(" · ");
}

export function describeProfileNotes(user: DashboardUserDetailDto) {
  const notes: { id: string; text: string }[] = [];
  if (user.accountStatus !== "confirmed") {
    const status = ACCOUNT_STATUS_LABELS[user.accountStatus];
    notes.push({ id: "account", text: `Estado de la cuenta: ${status}` });
  }
  if (looksLikeEmailTypo(user)) {
    const text = `Email sin confirmar · ${EMAIL_TYPO_HINT}`;
    notes.push({ id: "typo", text });
  }
  if (hasPendingOnboarding(user.stage)) {
    const text = "Todavía no completó el onboarding";
    notes.push({ id: "onboarding", text });
  }
  return notes;
}

// --- Activity tiles ---

export interface UserStat {
  id: string;
  label: string;
  // null = the backend didn't send it.
  value: number | null;
  note: { highlight?: string; text: string } | null;
}

function describeRecent(count: number | undefined): UserStat["note"] {
  if (count === undefined) return null;
  if (count === 0) return { text: "Sin cambios en los últimos 30 días" };
  return { highlight: `▲ ${count}`, text: "en los últimos 30 días" };
}

export function buildUserStats(user: DashboardUserDetailDto): UserStat[] {
  const { activity, summary } = user;
  return [
    {
      id: "conversations",
      label: "Conversaciones con Lila",
      value: summary.conversations,
      note: describeRecent(activity?.conversationsLast30Days),
    },
    {
      id: "cycle-reports",
      label: "Registros de ciclo",
      value: summary.cycleReports,
      note: describeRecent(activity?.cycleReportsLast30Days),
    },
    {
      id: "active-days",
      label: "Días con actividad",
      value: activity?.activeDaysLast30Days ?? null,
      note: activity ? { highlight: "de 30", text: "en el último mes" } : null,
    },
  ];
}

// --- Subscription ---

interface SubscriptionRow {
  id: string;
  label: string;
  value: string;
}

export interface SubscriptionPanelCopy {
  subtitle?: string;
  rows: SubscriptionRow[];
  emptyText?: string;
}

const STORE_NAMES: Partial<Record<SubscriptionSource, string>> = {
  apple_iap: "App Store",
  google_play: "Google Play",
};

const GATEWAY_STORE_NAMES: Partial<Record<PaymentGateway, string>> = {
  apple: "App Store",
  google: "Google Play",
};

function describeSubtitle(detail: UserSubscriptionDetailDto): string {
  if (detail.source === "admin_trial") return "Cortesía, sin cobros";
  const store = STORE_NAMES[detail.source];
  if (store) return `Se gestiona en ${store}`;
  const ending = detail.cancelAtPeriodEnd || detail.status === "canceled";
  return ending ? "No se renovará" : "Renovación automática con Wompi";
}

// "Próximo cobro" only when Wompi will really charge on that date.
function describeDateLabel(detail: UserSubscriptionDetailDto): string {
  const renews = detail.status === "active" && !detail.cancelAtPeriodEnd;
  if (!renews || detail.source === "admin_trial") return "Vence";
  return detail.source === "paid" ? "Próximo cobro" : "Renueva";
}

function describeInterval(intervalDays: number | null): string {
  if (intervalDays === null) return "";
  if (intervalDays === 30) return " / mes";
  if (intervalDays === 365) return " / año";
  return ` cada ${intervalDays} días`;
}

// A courtesy plan shows no price: she is not paying it.
function describePlanLine(detail: UserSubscriptionDetailDto): string {
  const { plan, source } = detail;
  if (!plan) return "—";
  if (source === "admin_trial") return plan.name;
  const price = formatCurrency(plan.amountInCents);
  return `${plan.name} · ${price}${describeInterval(plan.intervalDays)}`;
}

function formatOptionalDate(isoString: string | null): string {
  return isoString ? formatBogotaDate(isoString) : "—";
}

function describeMethod(detail: UserSubscriptionDetailDto): string {
  if (detail.paymentMethod) return formatPaymentMethod(detail.paymentMethod);
  return STORE_NAMES[detail.source] ?? "—";
}

function subscriptionRows(
  detail: UserSubscriptionDetailDto,
): SubscriptionRow[] {
  return [
    { id: "plan", label: "Plan", value: describePlanLine(detail) },
    {
      id: "status",
      label: "Estado",
      value: SUBSCRIPTION_STATUS_LABELS[detail.status],
    },
    {
      id: "period-end",
      label: describeDateLabel(detail),
      value: formatOptionalDate(detail.currentPeriodEnd),
    },
    { id: "method", label: "Método de pago", value: describeMethod(detail) },
    {
      id: "started",
      label: "Suscrita desde",
      value: formatOptionalDate(detail.startedAt),
    },
  ];
}

// What an older backend (no `subscriptionDetail`) still tells us.
function summaryRows(user: DashboardUserDetailDto): SubscriptionRow[] {
  const { lastPayment, subscriptionStatus } = user.summary;
  const payment = lastPayment
    ? `${formatCurrency(lastPayment.amountInCents)} · ${formatBogotaDate(lastPayment.paidAt)}`
    : "—";
  return [
    { id: "plan", label: "Plan", value: describeUserPlan(user) },
    {
      id: "status",
      label: "Estado",
      value: SUBSCRIPTION_STATUS_LABELS[subscriptionStatus],
    },
    { id: "last-payment", label: "Último pago", value: payment },
  ];
}

export function describeSubscriptionPanel(
  user: DashboardUserDetailDto,
): SubscriptionPanelCopy {
  const detail = user.subscriptionDetail;
  if (detail === undefined) return { rows: summaryRows(user) };
  if (detail === null) {
    return {
      rows: [],
      emptyText: "No tiene una suscripción: está en el plan Free.",
    };
  }
  return { subtitle: describeSubtitle(detail), rows: subscriptionRows(detail) };
}

// --- Payments ---

const PAYMENT_CONCEPTS: Record<UserPaymentDto["type"], string> = {
  INITIAL: "Compra",
  RENEWAL: "Renovación automática",
};

export function describePaymentConcept(payment: UserPaymentDto): string {
  return `${PAYMENT_CONCEPTS[payment.type]} · ${payment.planName}`;
}

export function describePaymentSource(payment: UserPaymentDto): string {
  if (payment.paymentMethod) return formatPaymentMethod(payment.paymentMethod);
  return GATEWAY_STORE_NAMES[payment.provider] ?? "—";
}

// --- Timeline ---

export type MilestoneTone = "success" | "primary" | "secondary";

const PRODUCT_MILESTONES: TimelineMilestoneKey[] = [
  "first_cycle_report",
  "first_conversation",
  "checkout_attempt",
  "subscription",
];

type ReachedMilestone = TimelineMilestoneDto & { reachedAt: string };

// Newest first; on the same instant the later step of the journey goes on top.
export function reachedMilestones(timeline: TimelineMilestoneDto[]) {
  return timeline
    .filter((m): m is ReachedMilestone => m.reachedAt !== null)
    .reverse()
    .sort((a, b) => Date.parse(b.reachedAt) - Date.parse(a.reachedAt));
}

// Figma: the latest milestone is green, product ones plum, sign-up ones gray.
export function milestoneTone(
  key: TimelineMilestoneKey,
  isLatest: boolean,
): MilestoneTone {
  if (isLatest) return "success";
  return PRODUCT_MILESTONES.includes(key) ? "primary" : "secondary";
}
