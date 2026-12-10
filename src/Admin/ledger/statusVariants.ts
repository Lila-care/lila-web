// Estado/Badge variants (Figma 1212:3). The classes are literal strings so Tailwind can see them.
export type StatusVariant =
  | "active"
  | "at_risk"
  | "inactive"
  | "unconfirmed"
  | "onboarding"
  | "past_due";

export const STATUS_VARIANTS: StatusVariant[] = [
  "active",
  "at_risk",
  "inactive",
  "unconfirmed",
  "onboarding",
  "past_due",
];

export const STATUS_LABELS: Record<StatusVariant, string> = {
  active: "Activa",
  at_risk: "En riesgo",
  inactive: "Inactiva",
  unconfirmed: "Sin confirmar",
  onboarding: "En onboarding",
  past_due: "Pago vencido",
};

// What each state means in days, for the legend of the catalog and tooltips.
export const STATUS_DEFINITIONS: Record<StatusVariant, string> = {
  active: "Menos de 7 días sin actividad",
  at_risk: "Entre 7 y 30 días sin actividad",
  inactive: "Más de 30 días sin actividad",
  unconfirmed: "Todavía no confirmó su correo",
  onboarding: "Está respondiendo el onboarding",
  past_due: "Su pago no se procesó",
};

export const STATUS_DOT_CLASSES: Record<StatusVariant, string> = {
  active: "bg-status-success-dot",
  at_risk: "bg-status-warning-dot",
  inactive: "bg-text-muted",
  unconfirmed: "bg-status-info-dot",
  onboarding: "bg-brand-purple",
  past_due: "bg-status-danger-dot",
};

export const STATUS_BADGE_CLASSES: Record<StatusVariant, string> = {
  active: "bg-status-success-bg text-teal-700",
  at_risk: "bg-status-warning-bg text-status-warning-text",
  inactive: "bg-surface-muted text-text-secondary",
  unconfirmed: "bg-status-info-bg text-status-info-text",
  onboarding: "bg-surface-brand-light text-status-onboarding-text",
  past_due: "bg-status-danger-bg text-status-danger-text",
};
