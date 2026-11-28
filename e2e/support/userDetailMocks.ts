// Fixtures for GET /admin/dashboard/users/:userId. `buildLegacyDetail` is the response of a
// backend without activity, subscriptionDetail and payments.
import type {
  DashboardUserDetailDto,
  TimelineMilestoneKey,
  UserPaymentDto,
  UserSubscriptionDetailDto,
} from "../../src/api/users";
import { PREMIUM, buildUser } from "./adminMocks";

const MILESTONE_KEYS: TimelineMilestoneKey[] = [
  "registered",
  "confirmed",
  "onboarding_started",
  "onboarding_question_reached",
  "onboarding_completed",
  "first_cycle_report",
  "first_conversation",
  "checkout_attempt",
  "subscription",
];

export function buildTimeline(
  reached: Partial<Record<TimelineMilestoneKey, string>>,
  detail?: string,
) {
  return MILESTONE_KEYS.map((key) => ({
    key,
    reachedAt: reached[key] ?? null,
    ...(key === "onboarding_question_reached" && detail ? { detail } : {}),
  }));
}

export function buildLegacyDetail(
  overrides: Partial<DashboardUserDetailDto> = {},
): DashboardUserDetailDto {
  return {
    ...buildUser(),
    tiers: [],
    timeline: buildTimeline({ registered: "2026-10-05T15:00:00.000Z" }),
    stoppedAt: null,
    summary: {
      conversations: 2,
      cycleReports: 1,
      plan: null,
      subscriptionStatus: "none",
      lastPayment: null,
    },
    ...overrides,
  };
}

export function buildSubscription(
  overrides: Partial<UserSubscriptionDetailDto> = {},
): UserSubscriptionDetailDto {
  return {
    source: "paid",
    plan: {
      planId: "premium",
      name: "Premium",
      amountInCents: 1_990_000,
      intervalDays: 30,
    },
    status: "active",
    currentPeriodEnd: "2026-12-05T15:00:00.000Z",
    cancelAtPeriodEnd: false,
    startedAt: "2026-10-05T15:00:00.000Z",
    paymentMethod: { type: "CARD", brand: "VISA", lastFour: "4417" },
    ...overrides,
  };
}

export function buildUserPayment(
  overrides: Partial<UserPaymentDto> = {},
): UserPaymentDto {
  return {
    transactionId: "tx-1",
    createdAt: "2026-11-05T15:00:00.000Z",
    type: "RENEWAL",
    planName: "Premium",
    amountInCents: 1_990_000,
    status: "APPROVED",
    paymentMethod: { type: "CARD", brand: "VISA", lastFour: "4417" },
    provider: "wompi",
    ...overrides,
  };
}

// The subscriber drawn in Figma 1162:528.
export function buildSubscriberDetail(
  overrides: Partial<DashboardUserDetailDto> = {},
): DashboardUserDetailDto {
  return {
    ...buildLegacyDetail({
      userId: "sub-valentina",
      email: "valentina@example.com",
      preferredName: "Valentina R.",
      provider: "google",
      createdAt: "2026-10-05T15:00:00.000Z",
      stage: "subscribed",
      subscriptionStatus: "active",
      plan: PREMIUM,
    }),
    timeline: buildTimeline({
      registered: "2026-10-05T15:00:00.000Z",
      confirmed: "2026-10-05T15:05:00.000Z",
      onboarding_started: "2026-10-05T15:10:00.000Z",
      onboarding_completed: "2026-10-05T15:20:00.000Z",
      first_cycle_report: "2026-10-06T15:00:00.000Z",
      first_conversation: "2026-10-07T15:00:00.000Z",
      subscription: "2026-10-08T15:00:00.000Z",
    }),
    summary: {
      conversations: 34,
      cycleReports: 41,
      plan: PREMIUM,
      subscriptionStatus: "active",
      lastPayment: {
        amountInCents: 1_990_000,
        paidAt: "2026-11-05T15:00:00.000Z",
      },
    },
    activity: {
      conversationsLast30Days: 7,
      cycleReportsLast30Days: 0,
      activeDaysLast30Days: 18,
    },
    subscriptionDetail: buildSubscription(),
    payments: [
      buildUserPayment(),
      buildUserPayment({
        transactionId: "tx-0",
        createdAt: "2026-10-05T15:00:00.000Z",
        type: "INITIAL",
        status: "DECLINED",
        paymentMethod: null,
      }),
    ],
    ...overrides,
  };
}
