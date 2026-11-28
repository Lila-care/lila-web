import { authFetch } from "@/api/authFetch";
import { handleResponse, jsonAuthHeaders } from "@/api/http";
import type { PaymentMethodDto, PaymentStatus } from "@/api/payments";

const BASE_URL = import.meta.env.VITE_API_URL;

// --- Types (mirror BE contract exactly — GET /admin/dashboard/users[/export|/:userId]) ---

export type AccountStatus =
  | "unconfirmed"
  | "confirmed"
  | "force_change_password";

export type AuthProvider = "google" | "password";

export type UserStage =
  | "unconfirmed"
  | "no_onboarding"
  | "onboarding_in_progress"
  | "onboarding_completed"
  | "subscribed";

export type SubscriptionStatus = "active" | "past_due" | "canceled" | "none";

export type AttentionReason =
  | "unconfirmed_email"
  | "onboarding_stalled"
  | "checkout_abandoned"
  | "past_due"
  | "inactive_24h";

export interface OnboardingProgressDto {
  currentQuestionIndex: number;
  totalQuestions: number;
  startedAt: string;
  updatedAt: string;
}

export interface DashboardUserListItemDto {
  userId: string;
  email: string | undefined;
  createdAt: string;
  accountStatus: AccountStatus;
  provider: AuthProvider;
  stage: UserStage;
  onboarding: OnboardingProgressDto | null;
  conversations: number;
  cycleReports: number;
  lastActivityAt: string | null;
  subscriptionStatus: SubscriptionStatus;
  // Only while the subscription is `active` or `past_due`; null = free.
  plan: { planId: string; name: string } | null;
  // Active courtesy subscription granted by an admin.
  isInvited: boolean;
  checkoutAttempts: number;
  attentionReason: AttentionReason | null;
}

export interface PaginatedDashboardUsersDto {
  data: DashboardUserListItemDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type TimelineMilestoneKey =
  | "registered"
  | "confirmed"
  | "onboarding_started"
  | "onboarding_question_reached"
  | "onboarding_completed"
  | "first_cycle_report"
  | "first_conversation"
  | "checkout_attempt"
  | "subscription";

export interface TimelineMilestoneDto {
  key: TimelineMilestoneKey;
  reachedAt: string | null;
  // "N/total" on onboarding_question_reached.
  detail?: string;
}

export interface UserSummaryDto {
  conversations: number;
  cycleReports: number;
  plan: { planId: string; name: string } | null;
  subscriptionStatus: SubscriptionStatus;
  lastPayment: { amountInCents: number; paidAt: string } | null;
}

export interface UserActivityDto {
  conversationsLast30Days: number;
  cycleReportsLast30Days: number;
  activeDaysLast30Days: number;
}

export type SubscriptionSource =
  | "paid"
  | "admin_trial"
  | "apple_iap"
  | "google_play";

export interface UserSubscriptionDetailDto {
  source: SubscriptionSource;
  plan: {
    planId: string;
    name: string;
    amountInCents: number;
    intervalDays: number | null;
  } | null;
  status: SubscriptionStatus;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  // First approved payment.
  startedAt: string | null;
  // From the last approved payment.
  paymentMethod: PaymentMethodDto | null;
}

export type PaymentType = "INITIAL" | "RENEWAL";

export type PaymentGateway = "wompi" | "apple" | "google";

export interface UserPaymentDto {
  transactionId: string;
  createdAt: string;
  type: PaymentType;
  planName: string;
  amountInCents: number;
  status: PaymentStatus;
  paymentMethod: PaymentMethodDto | null;
  provider: PaymentGateway;
}

export interface DashboardUserDetailDto extends DashboardUserListItemDto {
  preferredName?: string;
  tiers: string[];
  timeline: TimelineMilestoneDto[];
  stoppedAt: TimelineMilestoneKey | null;
  summary: UserSummaryDto;
  // Optional: an older backend doesn't send them.
  activity?: UserActivityDto;
  // null = no subscription.
  subscriptionDetail?: UserSubscriptionDetailDto | null;
  // Newest first.
  payments?: UserPaymentDto[];
}

export type UsersSortKey =
  | "createdAt"
  | "email"
  | "lastActivityAt"
  | "conversations"
  | "cycleReports"
  | "stage";

export type SortOrder = "asc" | "desc";

// Filters and ordering shared by the list and its export.
export interface UsersFilterQuery {
  search?: string;
  stage?: UserStage;
  // "free", "invited" or a planId.
  plan?: string;
  // YYYY-MM-DD, Bogotá days, inclusive.
  from?: string;
  to?: string;
  // true → from/to filter lastActivityAt instead of createdAt.
  activeInRange?: boolean;
  sort?: UsersSortKey;
  order?: SortOrder;
}

export interface UsersQuery extends UsersFilterQuery {
  page: number;
  limit: number;
}

// --- API functions ---

function toFilterParams(query: UsersFilterQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.stage) params.set("stage", query.stage);
  if (query.plan) params.set("plan", query.plan);
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  if (query.activeInRange) params.set("activeInRange", "true");
  if (query.sort) params.set("sort", query.sort);
  if (query.order) params.set("order", query.order);
  return params;
}

export async function fetchUsers(
  token: string,
  query: UsersQuery,
  signal?: AbortSignal,
): Promise<PaginatedDashboardUsersDto> {
  const params = toFilterParams(query);
  params.set("page", String(query.page));
  params.set("limit", String(query.limit));
  const res = await authFetch(`${BASE_URL}/admin/dashboard/users?${params}`, {
    headers: jsonAuthHeaders(token),
    signal,
  });
  return handleResponse<PaginatedDashboardUsersDto>(res);
}

// Every row matching the filters. The endpoint rejects `page`/`limit`.
export async function fetchUsersExport(
  token: string,
  query: UsersFilterQuery,
  signal?: AbortSignal,
): Promise<DashboardUserListItemDto[]> {
  const res = await authFetch(
    `${BASE_URL}/admin/dashboard/users/export?${toFilterParams(query)}`,
    { headers: jsonAuthHeaders(token), signal },
  );
  const body = await handleResponse<{ data: DashboardUserListItemDto[] }>(res);
  return body.data;
}

export async function fetchUserDetails(
  token: string,
  userId: string,
  signal?: AbortSignal,
): Promise<DashboardUserDetailDto> {
  const res = await authFetch(
    `${BASE_URL}/admin/dashboard/users/${encodeURIComponent(userId)}`,
    { headers: jsonAuthHeaders(token), signal },
  );
  return handleResponse<DashboardUserDetailDto>(res);
}
