import type {
  SortOrder,
  UsersFilterQuery,
  UserStage,
  UsersSortKey,
} from "@/api/users";
import { USER_STAGES } from "@/Admin/usersFormat";
import { toBogotaDateInputValue } from "@/Admin/bogotaDate";

// Filters of the Usuarias list live in the URL
// (?search=&plan=&stage=&activity=&sort=&order=&page=) so a shared link opens the same list.

export const ACTIVITY_DAYS = [7, 30, 90] as const;

export type ActivityDays = (typeof ACTIVITY_DAYS)[number];

export interface UsersFilters {
  search: string;
  // "free", "invited", a planId, or "" for any.
  plan: string;
  stage: UserStage | "";
  // Active in the last N Bogotá days; null = any time.
  activity: ActivityDays | null;
  sort: UsersSortKey;
  order: SortOrder;
  page: number;
}

export const DEFAULT_SORT: UsersSortKey = "createdAt";
export const DEFAULT_ORDER: SortOrder = "desc";

export const DEFAULT_FILTERS: UsersFilters = {
  search: "",
  plan: "",
  stage: "",
  activity: null,
  sort: DEFAULT_SORT,
  order: DEFAULT_ORDER,
  page: 1,
};

const SORT_KEYS: UsersSortKey[] = [
  "createdAt",
  "email",
  "lastActivityAt",
  "conversations",
  "cycleReports",
  "stage",
];

export function parseUsersFilters(params: URLSearchParams): UsersFilters {
  const stage = params.get("stage");
  const sort = params.get("sort");
  const activity = Number(params.get("activity"));
  const page = Number(params.get("page"));
  return {
    search: params.get("search")?.trim() ?? "",
    plan: params.get("plan")?.trim() ?? "",
    stage: USER_STAGES.includes(stage as UserStage) ? (stage as UserStage) : "",
    activity: ACTIVITY_DAYS.find((days) => days === activity) ?? null,
    sort: SORT_KEYS.includes(sort as UsersSortKey)
      ? (sort as UsersSortKey)
      : DEFAULT_SORT,
    order: params.get("order") === "asc" ? "asc" : DEFAULT_ORDER,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

// Only non-default values are written, so the clean list stays at a clean `/admin/users`.
export function filtersToParams(filters: UsersFilters): Record<string, string> {
  const entries: Record<string, string> = {};
  if (filters.search) entries.search = filters.search;
  if (filters.plan) entries.plan = filters.plan;
  if (filters.stage) entries.stage = filters.stage;
  if (filters.activity) entries.activity = String(filters.activity);
  if (filters.sort !== DEFAULT_SORT) entries.sort = filters.sort;
  if (filters.order !== DEFAULT_ORDER) entries.order = filters.order;
  if (filters.page > 1) entries.page = String(filters.page);
  return entries;
}

// What "Limpiar" resets: everything that narrows the list (not the sort).
export function hasActiveFilters(filters: UsersFilters): boolean {
  return !!(
    filters.search ||
    filters.plan ||
    filters.stage ||
    filters.activity
  );
}

function bogotaDaysAgo(days: number): string {
  return toBogotaDateInputValue(
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString(),
  );
}

// The API form of the filters (shared by the list and the CSV export). "Last N days" covers
// N Bogotá calendar days including today.
export function toUsersQuery(filters: UsersFilters): UsersFilterQuery {
  const { search, plan, stage, activity, sort, order } = filters;
  return {
    search: search || undefined,
    plan: plan || undefined,
    stage: stage || undefined,
    ...(activity && {
      from: bogotaDaysAgo(activity - 1),
      to: bogotaDaysAgo(0),
      activeInRange: true,
    }),
    sort,
    order,
  };
}
