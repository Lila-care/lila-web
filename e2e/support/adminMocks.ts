// Shared fixtures + API mocks for the admin Resumen / Usuarias / Planes specs. Every call to
// ms-lila is mocked with page.route — nothing here touches real data.
import { expect, type Page } from "@playwright/test";
import type { DashboardStatsDto } from "../../src/api/dashboard";
import type { DashboardUserListItemDto } from "../../src/api/users";
import type { PaymentListItemDto } from "../../src/api/payments";
import { ADMIN_ROLES, API_URL, BASE_URL, fulfillJson } from "./learnMocks";

export { ADMIN_ROLES, API_URL, BASE_URL, fulfillJson };

export async function seedAdmin(
  page: Page,
  claims: Record<string, unknown> = {},
) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64");
  const payload = {
    sub: "admin-e2e",
    exp: Math.floor(Date.now() / 1000) + 3600,
    email: "andrea.ruiz@lila.app",
    "cognito:groups": ADMIN_ROLES,
    ...claims,
  };
  const token = `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.sig`;
  await page.goto(`${BASE_URL}/terms`);
  await page.evaluate(
    (value) => localStorage.setItem("lila_id_token", value),
    token,
  );
}

// Exact-path matchers: a glob on `/admin/dashboard/users*` would also swallow /export and
// /:userId.
const byPath = (path: string) => (url: URL) => url.pathname === path;
export const isStats = byPath("/admin/dashboard/stats");
export const isUsersList = byPath("/admin/dashboard/users");
export const isUsersExport = byPath("/admin/dashboard/users/export");
export const isPlans = byPath("/admin/subscription/plans");
export const isDiscounts = byPath("/admin/subscription/discounts");
export const isPayments = byPath("/admin/subscription/payments");
export const isRevenue = byPath("/admin/subscription/revenue-history");
export const isUserDetail = (url: URL) =>
  /^\/admin\/dashboard\/users\/(?!export$)[^/]+$/.test(url.pathname);

export const PREMIUM = { planId: "premium", name: "Premium" };

export function buildStats(
  overrides: Partial<DashboardStatsDto> = {},
): DashboardStatsDto {
  return {
    range: { days: 30, from: "2026-10-30", to: "2026-11-28" },
    totalUsers: 1166,
    previous: { newUsers: 100, activeUsers: 360, retentionRate: 0.65 },
    newUsers: { total: 128, byDay: [{ date: "2026-11-28", count: 128 }] },
    activeUsers: { total: 342 },
    cycleReports: { total: 18, byDay: [{ date: "2026-11-28", count: 18 }] },
    conversations: { total: 30, byDay: [{ date: "2026-11-28", count: 30 }] },
    retention: {
      newUsersInRange: 128,
      returned: 87,
      rate: 0.68,
      unconfirmedCount: 0,
    },
    funnel: {
      registered: 128,
      confirmed: 100,
      onboardingStarted: 80,
      onboardingCompleted: 60,
      firstCycleReport: 40,
      firstConversation: 30,
      activeSubscription: 5,
    },
    subscriptions: {
      totalSubscribers: 140,
      byStatus: { active: 120, past_due: 9, canceled: 11 },
      byPlan: [
        {
          planId: "premium",
          planName: "Premium",
          count: 140,
          activeCount: 120,
        },
      ],
      mrrInCents: 195_020_000,
    },
    profileTiers: { bienestar: 268, clinico: 74 },
    ...overrides,
  };
}

export function buildUser(
  overrides: Partial<DashboardUserListItemDto> = {},
): DashboardUserListItemDto {
  return {
    userId: "user-1",
    email: "usuaria@example.com",
    createdAt: "2026-11-08T15:00:00.000Z",
    accountStatus: "confirmed",
    provider: "password",
    stage: "onboarding_completed",
    onboarding: null,
    conversations: 2,
    cycleReports: 1,
    lastActivityAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    subscriptionStatus: "none",
    plan: null,
    isInvited: false,
    checkoutAttempts: 0,
    attentionReason: null,
    ...overrides,
  };
}

export function usersPage(
  data: DashboardUserListItemDto[],
  total = data.length,
  page = 1,
) {
  return { data, total, page, limit: 10, totalPages: Math.ceil(total / 10) };
}

export function buildPayment(
  overrides: Partial<PaymentListItemDto> = {},
): PaymentListItemDto {
  return {
    transactionId: "tx-1",
    createdAt: "2026-11-23T15:00:00.000Z",
    userId: "user-1",
    email: "usuaria@example.com",
    planId: "premium",
    planName: "Premium",
    amountInCents: 1_990_000,
    status: "APPROVED",
    paymentMethod: { type: "CARD", brand: "VISA", lastFour: "4417" },
    ...overrides,
  };
}

export const REVENUE_MONTHS = [
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
  "2026-11",
].map((month, index) => ({
  month,
  collectedInCents: (index + 4) * 30_000_000,
}));

// Empty-but-valid responses for everything the three screens ask for. Register specific
// mocks AFTER calling this: the last registered route wins.
export async function mockAdminApi(page: Page) {
  await page.route(isStats, (route) => {
    const days = Number(
      new URL(route.request().url()).searchParams.get("days"),
    );
    const base = buildStats();
    return fulfillJson(route, { ...base, range: { ...base.range, days } });
  });
  await page.route(isUsersList, (route) => fulfillJson(route, usersPage([])));
  await page.route(isUsersExport, (route) => fulfillJson(route, { data: [] }));
  await page.route(isPlans, (route) => fulfillJson(route, []));
  await page.route(isDiscounts, (route) => fulfillJson(route, []));
  await page.route(isPayments, (route) =>
    fulfillJson(route, { items: [], nextCursor: null }),
  );
  await page.route(isRevenue, (route) =>
    fulfillJson(route, { months: REVENUE_MONTHS }),
  );
}

export async function expectNoHorizontalOverflow(page: Page, width: number) {
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(scrollWidth).toBeLessThanOrEqual(width);
}
