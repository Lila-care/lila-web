// Populated API mocks for the transversal checks of the admin v2 redesign (KAN-232): one
// call mocks every screen with realistic data, so a spec can walk all of them. Per-screen
// behavior stays tested in each screen's own spec; these fixtures only need to fill the layout.
// Anything not mocked answers 500 so a stray request fails loudly.
import type { Page } from "@playwright/test";
import {
  ADMIN_ROLES,
  API_URL,
  BASE_URL,
  buildArticle,
  fulfillJson,
  seedSession,
} from "./learnMocks";

export interface AdminScreen {
  name: string;
  path: string;
  // Locator-free readiness: a data-testid that is visible once the screen has its data.
  readyTestId: string;
}

// The screens of the epic (KAN-229 Notificaciones is out of scope). The two filtered users
// views and the ficha are screens of their own for the layout.
export const ADMIN_SCREENS: AdminScreen[] = [
  { name: "Resumen", path: "/admin/dashboard", readyTestId: "dashboard-content" },
  {
    name: "Requieren atención",
    path: "/admin/dashboard/attention",
    readyTestId: "attention-groups",
  },
  { name: "Usuarias", path: "/admin/users", readyTestId: "users-states" },
  {
    name: "Usuarias · En riesgo",
    path: "/admin/users?activity=at_risk",
    readyTestId: "users-breadcrumb",
  },
  {
    name: "Usuarias · Sin confirmar",
    path: "/admin/users?stage=unconfirmed",
    readyTestId: "users-breadcrumb",
  },
  {
    name: "Ficha de usuaria",
    path: "/admin/users?user=u1",
    readyTestId: "user-panel",
  },
  { name: "Registros de ciclo", path: "/admin/reports", readyTestId: "reports-page" },
  {
    name: "Conversaciones",
    path: "/admin/conversations",
    readyTestId: "conversations-page",
  },
  { name: "Formularios", path: "/admin/forms", readyTestId: "form-row" },
  { name: "Artículos de Aprende", path: "/admin/content", readyTestId: "content-article-row" },
  { name: "Planes y pagos", path: "/admin/plans", readyTestId: "plans-overview" },
];

const DAY_MS = 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 8, 9); // 2026-09-09 .. 2026-10-08, 30 days

function byDay(seed: number) {
  return Array.from({ length: 30 }, (_, i) => ({
    date: new Date(START + i * DAY_MS).toISOString().slice(0, 10),
    count: 5 + ((i * seed) % 17),
  }));
}

const STATS = {
  range: { days: 30, from: "2026-09-09", to: "2026-10-08" },
  newUsers: { total: 189, byDay: byDay(3) },
  activeUsers: { total: 143 },
  cycleReports: { total: 412, byDay: byDay(5) },
  conversations: { total: 548, byDay: byDay(7) },
  retention: { newUsersInRange: 189, returned: 80, rate: 80 / 189, unconfirmedCount: 3 },
  funnel: {
    registered: 189,
    confirmed: 181,
    onboardingStarted: 170,
    onboardingCompleted: 142,
    firstCycleReport: 118,
    firstConversation: 97,
    activeSubscription: 64,
  },
  subscriptions: {
    totalSubscribers: 73,
    byStatus: { active: 64, past_due: 9, canceled: 3 },
    byPlan: [
      { planId: "plan-1", planName: "Premium", count: 46 },
      { planId: "plan-2", planName: "Invited", count: 18 },
    ],
    mrrInCents: 486_000_000,
  },
  profileTiers: { bienestar: 61, clinico: 23 },
};

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

function buildUser(n: number, overrides: Record<string, unknown> = {}) {
  return {
    userId: `u${n}`,
    email: `usuaria.con.un.correo.bastante.largo${n}@example.com`,
    createdAt: "2026-09-12T15:00:00.000Z",
    accountStatus: "confirmed",
    provider: "password",
    stage: "onboarding_completed",
    onboarding: null,
    conversations: 2,
    cycleReports: 1,
    lastActivityAt: hoursAgo(3 + n),
    subscriptionStatus: "none",
    checkoutAttempts: 0,
    attentionReason: null,
    ...overrides,
  };
}

const USERS = [
  buildUser(1),
  buildUser(2, { subscriptionStatus: "past_due", attentionReason: "past_due", stage: "subscribed" }),
  buildUser(3, { accountStatus: "unconfirmed", stage: "unconfirmed", lastActivityAt: null, email: "lucia.paredes@gmail.con" }),
  buildUser(4, {
    stage: "onboarding_in_progress",
    onboarding: { currentQuestionIndex: 7, totalQuestions: 18, startedAt: hoursAgo(80), updatedAt: hoursAgo(72) },
  }),
  buildUser(5, { lastActivityAt: hoursAgo(24 * 12) }),
];

const ATTENTION = [
  buildUser(2, { subscriptionStatus: "past_due", attentionReason: "past_due", stage: "subscribed" }),
  buildUser(4, { attentionReason: "onboarding_stalled", stage: "onboarding_in_progress" }),
  buildUser(3, { attentionReason: "unconfirmed_email", accountStatus: "unconfirmed", stage: "unconfirmed" }),
];

const DETAIL = {
  ...buildUser(1, { subscriptionStatus: "past_due", attentionReason: "past_due", stage: "subscribed" }),
  userId: "u1",
  tiers: [],
  timeline: [
    { key: "registered", reachedAt: "2026-10-05T19:00:00.000Z" },
    { key: "confirmed", reachedAt: "2026-10-05T19:05:00.000Z" },
    { key: "onboarding_completed", reachedAt: "2026-10-05T19:15:00.000Z" },
  ],
  stoppedAt: null,
  summary: {
    conversations: 6,
    cycleReports: 14,
    plan: { planId: "p1", name: "Premium" },
    subscriptionStatus: "past_due",
    lastPayment: { amountInCents: 7_600_000, paidAt: "2026-11-05T15:00:00.000Z" },
  },
};

const QUESTIONS = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `q${i}`,
    order: i,
    text: `Pregunta ${i + 1}`,
    key: `k${i}`,
  }));

const FORM_BASE = {
  description: "Cómo se sienten",
  isDefault: false,
  createdBy: "admin-e2e",
  createdAt: "2026-07-01T00:00:00.000Z",
  updatedAt: "2026-07-01T00:00:00.000Z",
};

const FORMS = [
  { ...FORM_BASE, formId: "f1", name: "Onboarding", objective: "Conocer a la usuaria", status: "live", version: 3, isDefault: true, questions: QUESTIONS(18) },
  { ...FORM_BASE, formId: "f2", name: "Síntomas del día", objective: "Registrar síntomas", status: "live", version: 1, questions: QUESTIONS(6) },
  { ...FORM_BASE, formId: "f3", name: "Check-in emocional", objective: "Medir ánimo", status: "draft", version: 2, questions: QUESTIONS(5) },
];

const ARTICLES = [
  buildArticle({ articleId: "a1", title: "Tu energía en la fase lútea" }),
  buildArticle({ articleId: "a2", slug: "ovulacion", title: "Ovulación: señales del cuerpo", phase: "OVULATION", status: "IN_REVIEW" }),
  buildArticle({ articleId: "a3", slug: "colicos", title: "Cólicos: qué es normal y qué no", phase: "MENSTRUATION", status: "DRAFT" }),
];

const PLANS = [
  { planId: "plan-1", name: "Premium", amountInCents: 2_990_000, currency: "COP", intervalDays: 30, status: "active", maxInteractionsPerDay: 20 },
  { planId: "plan-2", name: "Invited", amountInCents: 0, currency: "COP", intervalDays: null, status: "active", maxInteractionsPerDay: null },
];

const SUBSCRIBERS = [1, 2, 3].map((n) => ({
  userId: `u${n}`,
  email: `suscriptora${n}@example.com`,
  planName: "Premium",
  status: "active",
  currentPeriodEnd: "2026-10-18T12:00:00.000Z",
  source: "paid",
}));

const EMAIL_SUMMARY = {
  campaign: "nueva_version",
  total: 0,
  p1: { se_me_olvida: 0, no_se_que_hacer: 0, algo_no_funciona: 0, no_registro_diario: 0, otra: 0 },
  p2: { si: 0, no: 0, no_sabia: 0 },
  p3: { recordatorios_fase: 0, chat_lila: 0, contenido_aprende: 0, resumen_patrones: 0 },
  interviewAccepted: 0,
};

const page1 = (data: unknown[], total = data.length) => ({
  data,
  total,
  page: 1,
  limit: 20,
  totalPages: 1,
});

// Exact-path matchers: the glob /admin/dashboard/users* would also swallow /recent,
// /attention and /:userId.
const path = (pathname: string) => (url: URL) => url.pathname === pathname;
const isUserDetail = (url: URL) =>
  /^\/admin\/dashboard\/users\/(?!recent$|attention$)[^/]+$/.test(url.pathname);

export async function mockAdminV2Api(page: Page) {
  await page.route(`${API_URL}/**`, (route) =>
    fulfillJson(route, { message: "not mocked" }, 500),
  );
  await page.route(path("/admin/dashboard/stats"), (route) => fulfillJson(route, STATS));
  await page.route(path("/admin/dashboard/users/recent"), (route) => fulfillJson(route, USERS));
  await page.route(path("/admin/dashboard/users/attention"), (route) =>
    fulfillJson(route, ATTENTION),
  );
  await page.route(isUserDetail, (route) => fulfillJson(route, DETAIL));
  await page.route(path("/admin/dashboard/users"), (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("limit") === "1") {
      return fulfillJson(route, { ...page1([], 236), limit: 1 });
    }
    return fulfillJson(route, page1(USERS, 1166));
  });
  await page.route(path("/admin/email-campaigns/nueva_version/summary"), (route) =>
    fulfillJson(route, EMAIL_SUMMARY),
  );
  await page.route(path("/lila/forms"), (route) => fulfillJson(route, FORMS));
  await page.route(path("/admin/learn/articles"), (route) => fulfillJson(route, ARTICLES));
  await page.route(path("/admin/learn/phase-banners"), (route) => fulfillJson(route, []));
  await page.route(path("/admin/subscription/plans"), (route) => fulfillJson(route, PLANS));
  await page.route(path("/admin/subscription/discounts"), (route) => fulfillJson(route, []));
  await page.route(path("/admin/subscription/subscribers"), (route) =>
    fulfillJson(route, { items: SUBSCRIBERS, nextCursor: null }),
  );
}

export async function openAdminScreen(page: Page, screen: AdminScreen) {
  await seedSession(page, ADMIN_ROLES);
  await mockAdminV2Api(page);
  await page.goto(`${BASE_URL}${screen.path}`);
  await page.getByTestId(screen.readyTestId).first().waitFor({ state: "visible" });
}
