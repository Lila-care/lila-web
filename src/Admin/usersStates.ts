import type { UsersQuery } from "@/api/users";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";
import {
  bogotaDaysAgo,
  buildUsersHref,
  defaultSortFor,
  type UserActivity,
  type UsersFilters,
} from "@/Admin/usersFilters";

// The five states of the Usuarias screen (Figma 1215:177). Three are activity windows
// (`lastActivityAt`), two are the account stage. They are independent filters: an
// onboarding user with recent activity counts in both "En onboarding" and "Activas".
export type UsersStateKey =
  | "active"
  | "at_risk"
  | "inactive"
  | "onboarding"
  | "unconfirmed";

export const USERS_STATE_KEYS: UsersStateKey[] = [
  "active",
  "at_risk",
  "inactive",
  "onboarding",
  "unconfirmed",
];

export const STATE_VARIANT: Record<UsersStateKey, StatusVariant> = {
  active: "active",
  at_risk: "at_risk",
  inactive: "inactive",
  onboarding: "onboarding",
  unconfirmed: "unconfirmed",
};

export const STATE_LABELS: Record<UsersStateKey, string> = {
  active: "Activas",
  at_risk: "En riesgo",
  inactive: "Inactivas",
  onboarding: "En onboarding",
  unconfirmed: "Sin confirmar",
};

// Second line of the card ("44 % del total · <7 días").
export const STATE_CRITERIA: Record<UsersStateKey, string> = {
  active: "<7 días",
  at_risk: "7–30 días",
  inactive: "+30 días",
  onboarding: "sin terminar",
  unconfirmed: "sin confirmar",
};

// What the ⓘ and the screen subtitle say the state means, in the terms the BE can filter.
export const STATE_DEFINITIONS: Record<UsersStateKey, string> = {
  active: "con actividad registrada en los últimos 7 días",
  at_risk: "con 7 a 30 días sin actividad",
  inactive: "con más de 30 días sin actividad",
  onboarding: "que empezaron el onboarding y no lo terminaron",
  unconfirmed: "que no han confirmado su correo",
};

export function stateFromFilters(
  filters: Pick<UsersFilters, "activity" | "stage">,
): UsersStateKey | null {
  if (filters.activity) return filters.activity;
  if (filters.stage === "onboarding_in_progress") return "onboarding";
  if (filters.stage === "unconfirmed") return "unconfirmed";
  return null;
}

// Filter values that select a state; also clears the other kind of state filter, the
// registration range (an activity window uses the same from/to) and resets the sort.
export function filtersForState(key: UsersStateKey | null): Partial<UsersFilters> {
  const activity: UserActivity | "" =
    key === "active" || key === "at_risk" || key === "inactive" ? key : "";
  const stage =
    key === "onboarding"
      ? "onboarding_in_progress"
      : key === "unconfirmed"
        ? "unconfirmed"
        : "";
  return {
    activity,
    stage,
    from: "",
    to: "",
    activeInRange: false,
    ...defaultSortFor(activity),
  };
}

export function stateHref(key: UsersStateKey): string {
  return buildUsersHref(filtersForState(key));
}

type TotalsQuery = Omit<UsersQuery, "page" | "limit">;

// Bogotá calendar days, inclusive: active = today and the 6 days before; at risk = 7 to 30 days
// ago; inactive = 31 or more days ago.
export function activityQuery(activity: UserActivity): TotalsQuery {
  switch (activity) {
    case "active":
      return { activeInRange: true, from: bogotaDaysAgo(6), to: bogotaDaysAgo(0) };
    case "at_risk":
      return { activeInRange: true, from: bogotaDaysAgo(30), to: bogotaDaysAgo(7) };
    case "inactive":
      return { activeInRange: true, to: bogotaDaysAgo(31) };
  }
}

// The BE query that lists (or counts) a state.
export function stateQuery(key: UsersStateKey): TotalsQuery {
  switch (key) {
    case "onboarding":
      return { stage: "onboarding_in_progress" };
    case "unconfirmed":
      return { stage: "unconfirmed" };
    default:
      return activityQuery(key);
  }
}
