import type { AttentionReason, DashboardUserListItemDto } from "@/api/users";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";
import { looksLikeEmailTypo } from "@/Admin/usersFormat";

// The BE caps `limit` at 50 (MAX_ATTENTION_USERS_LIMIT in ms-lila). When it returns that many
// rows the real total is unknown, so the page says "las primeras N" instead of inventing it.
export const ATTENTION_PAGE_LIMIT = 50;

export type AttentionGroupId =
  | "past_due"
  | "onboarding_stalled"
  | "unconfirmed_email"
  | "premium_inactive"
  | "no_action_after_signup";

interface AttentionGroupDefinition {
  id: AttentionGroupId;
  title: string;
  // Dot colour of the group and of its rows (Figma 1227:1799), not the Resumen's per-reason one.
  status: StatusVariant;
  suggestedAction: string;
  definition: string;
  // BE reasons that fall in the group. Empty = the BE has no such reason ("Premium inactiva").
  reasons: AttentionReason[];
}

// Order = urgency, the one the frame lists them in.
export const ATTENTION_GROUP_DEFINITIONS: AttentionGroupDefinition[] = [
  {
    id: "past_due",
    title: "Pago vencido",
    status: "past_due",
    suggestedAction: "enviar recordatorio de pago",
    definition: "Usuarias cuya suscripción tiene el pago vencido (no se pudo procesar el cobro).",
    reasons: ["past_due"],
  },
  {
    id: "onboarding_stalled",
    title: "Onboarding detenido",
    status: "at_risk",
    suggestedAction: "enviar ayuda con la pregunta donde se quedó",
    definition: "Empezaron el onboarding y llevan más de 24 horas sin avanzar en las preguntas.",
    reasons: ["onboarding_stalled"],
  },
  {
    id: "unconfirmed_email",
    title: "Correo sin confirmar",
    status: "unconfirmed",
    suggestedAction: "revisar el correo y reenviar la confirmación",
    definition: "Se registraron hace más de una hora y todavía no confirman su correo, así que no pueden entrar.",
    reasons: ["unconfirmed_email"],
  },
  {
    id: "premium_inactive",
    title: "Premium inactiva",
    status: "inactive",
    suggestedAction: "mensaje de reactivación antes de la renovación",
    definition:
      "Suscripción activa y más de 30 días sin actividad. El backend no marca este motivo en la lista de atención, por eso todavía no se puede contar.",
    reasons: [],
  },
  {
    id: "no_action_after_signup",
    title: "Sin acción tras registro",
    status: "onboarding",
    suggestedAction: "mensaje de bienvenida o recordatorio para completar el pago",
    definition:
      "Cuentas confirmadas sin ninguna actividad 24 horas después de registrarse, o que abrieron el pago y no lo completaron.",
    reasons: ["inactive_24h", "checkout_abandoned"],
  },
];

export interface AttentionGroup {
  definition: AttentionGroupDefinition;
  // False when the BE has no way to say who belongs here (count shown as "No disponible aún").
  available: boolean;
  users: DashboardUserListItemDto[];
}

// Users keep the order the BE returns them in (most recently registered first) inside each
// group; the BE does not sort by urgency and the frame does not fix a within-group order.
export function groupAttentionUsers(
  users: DashboardUserListItemDto[],
): AttentionGroup[] {
  return ATTENTION_GROUP_DEFINITIONS.map((definition) => ({
    definition,
    available: definition.reasons.length > 0,
    users: users.filter(
      (user) =>
        user.attentionReason !== null &&
        definition.reasons.includes(user.attentionReason),
    ),
  }));
}

export function countFlaggedUsers(groups: AttentionGroup[]): number {
  return groups.reduce((total, group) => total + group.users.length, 0);
}

export function isTruncated(count: number): boolean {
  return count >= ATTENTION_PAGE_LIMIT;
}

const SUBTITLE_TAIL = "agrupadas por motivo y ordenadas por urgencia";

// Without a total from the BE: exact below the cap, "las primeras N" at the cap.
export function describeAttentionTotal(count: number | null): string {
  if (count === null) {
    return `Usuarias que necesitan una acción del equipo · ${SUBTITLE_TAIL}`;
  }
  if (count === 0) return "Ninguna usuaria necesita una acción del equipo ahora";
  if (isTruncated(count)) {
    return `Las primeras ${count} usuarias que necesitan una acción del equipo, puede haber más · ${SUBTITLE_TAIL}`;
  }
  const subject =
    count === 1 ? "1 usuaria necesita" : `${count} usuarias necesitan`;
  return `${subject} una acción del equipo · ${SUBTITLE_TAIL}`;
}

// "1 con posible error de tipeo" — the only per-group side figure the list data supports.
export function countEmailTypos(users: DashboardUserListItemDto[]): number {
  return users.filter(looksLikeEmailTypo).length;
}
