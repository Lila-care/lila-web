import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";
const ATTENTION_PATH = "/admin/dashboard/attention";

// KAN-225 — Requieren atención (Figma 1227:1799). Every API call is mocked with exact-path
// matchers; the BE endpoints are never hit.

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

function fakeIdToken(groups: string[]): string {
  const encode = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const payload = {
    sub: "admin-e2e",
    exp: Math.floor(Date.now() / 1000) + 3600,
    email: "admin@lila.app",
    "cognito:groups": groups,
  };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.fakesignature`;
}

async function seedAuthToken(page: Page, groups: string[] = ["admin"]) {
  await page.goto(BASE_URL);
  await page.evaluate((t) => localStorage.setItem("lila_id_token", t), fakeIdToken(groups));
}

const isAttention = (url: URL) => url.pathname === "/admin/dashboard/users/attention";
const isUserDetail = (url: URL) =>
  /^\/admin\/dashboard\/users\/(?!recent$|attention$)[^/]+$/.test(url.pathname);

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();

function listUser(id: string, email: string, overrides: Record<string, unknown>) {
  return {
    userId: id,
    email,
    createdAt: daysAgo(10),
    accountStatus: "confirmed",
    provider: "password",
    stage: "subscribed",
    onboarding: null,
    conversations: 0,
    cycleReports: 0,
    lastActivityAt: daysAgo(3),
    subscriptionStatus: "none",
    checkoutAttempts: 0,
    attentionReason: null,
    ...overrides,
  };
}

const ONBOARDING = (days: number) => ({
  currentQuestionIndex: 7,
  totalQuestions: 18,
  startedAt: daysAgo(days + 1),
  updatedAt: daysAgo(days),
});

// Listed in BE order (most recently registered first), mixed on purpose: the page regroups.
const USERS = [
  listUser("u-stalled-1", "ana.torres@example.com", {
    stage: "onboarding_in_progress",
    onboarding: ONBOARDING(3),
    attentionReason: "onboarding_stalled",
  }),
  listUser("u-past-due-1", "marta.silva@example.com", {
    subscriptionStatus: "past_due",
    attentionReason: "past_due",
    lastActivityAt: daysAgo(5),
  }),
  listUser("u-unconf-1", "lucia.paredes@gmail.con", {
    accountStatus: "unconfirmed",
    stage: "unconfirmed",
    lastActivityAt: null,
    createdAt: daysAgo(22),
    attentionReason: "unconfirmed_email",
  }),
  listUser("u-past-due-2", "juliana.p@example.com", {
    subscriptionStatus: "past_due",
    attentionReason: "past_due",
    lastActivityAt: daysAgo(3),
  }),
  listUser("u-idle-1", "rosa.herrera@example.com", {
    stage: "no_onboarding",
    lastActivityAt: null,
    createdAt: daysAgo(9),
    attentionReason: "inactive_24h",
  }),
  listUser("u-checkout-1", "elena.g@example.com", {
    stage: "onboarding_completed",
    checkoutAttempts: 2,
    attentionReason: "checkout_abandoned",
  }),
  listUser("u-unconf-2", "andrea.v@example.com", {
    accountStatus: "unconfirmed",
    stage: "unconfirmed",
    lastActivityAt: null,
    createdAt: daysAgo(4),
    attentionReason: "unconfirmed_email",
  }),
];

function detailOf(user: Record<string, unknown>) {
  return {
    ...user,
    tiers: [],
    timeline: [{ key: "registered", reachedAt: daysAgo(10) }],
    stoppedAt: null,
    summary: {
      conversations: 0,
      cycleReports: 0,
      plan: null,
      subscriptionStatus: user.subscriptionStatus,
      lastPayment: null,
    },
  };
}

const STATS = {
  range: { days: 30, from: "2026-09-09", to: "2026-10-08" },
  newUsers: { total: 1, byDay: [] },
  activeUsers: { total: 1 },
  cycleReports: { total: 1, byDay: [] },
  conversations: { total: 1, byDay: [] },
  retention: { newUsersInRange: 1, returned: 1, rate: 1, unconfirmedCount: 0 },
  funnel: { registered: 1, confirmed: 1, onboardingStarted: 1, onboardingCompleted: 1, firstCycleReport: 1, firstConversation: 1, activeSubscription: 1 },
  subscriptions: { totalSubscribers: 0, byStatus: { active: 0, past_due: 0, canceled: 0 }, byPlan: [], mrrInCents: 0 },
  profileTiers: { bienestar: 0, clinico: 0 },
};

interface Mocks {
  attention: unknown[];
  onAttentionRequest?: (url: URL) => void;
}

async function mockApi(page: Page, mocks: Mocks) {
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
  await page.route(isAttention, async (route) => {
    mocks.onAttentionRequest?.(new URL(route.request().url()));
    return fulfillJson(route, mocks.attention);
  });
  await page.route(isUserDetail, (route) => {
    const id = decodeURIComponent(new URL(route.request().url()).pathname.split("/").pop() ?? "");
    const user = USERS.find((u) => u.userId === id);
    return user ? fulfillJson(route, detailOf(user)) : fulfillJson(route, { message: "Not Found" }, 404);
  });
}

async function openAttention(page: Page, mocks: Mocks = { attention: USERS }) {
  await seedAuthToken(page);
  await mockApi(page, mocks);
  await page.goto(`${BASE_URL}${ATTENTION_PATH}`);
}

async function expectNoHorizontalOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

test.describe("Requieren atención — AC-1 lista agrupada por motivo", () => {
  test("encabezado, 5 KPI y grupos con su conteo, en orden de urgencia", async ({ page }) => {
    let requested: URL | null = null;
    await openAttention(page, { attention: USERS, onAttentionRequest: (url) => (requested = url) });

    await expect(page.getByRole("heading", { name: "Requieren atención", level: 1 })).toBeVisible();
    await expect(page.getByTestId("admin-page-header")).toContainText(
      "7 usuarias necesitan una acción del equipo · agrupadas por motivo y ordenadas por urgencia",
    );
    await expect(page.getByTestId("attention-breadcrumb")).toHaveText(/← Resumen\s*\/\s*Requieren atención/);
    expect(requested).not.toBeNull();
    expect(requested!.searchParams.get("limit")).toBe("50");

    const kpiValue = (id: string) => page.getByTestId(`attention-kpi-${id}-value`);
    await expect(kpiValue("past_due")).toHaveText("2");
    await expect(kpiValue("onboarding_stalled")).toHaveText("1");
    await expect(kpiValue("unconfirmed_email")).toHaveText("2");
    await expect(kpiValue("no_action_after_signup")).toHaveText("2");
    await expect(page.getByTestId("attention-kpi-unconfirmed_email")).toContainText("1 con posible error de tipeo");

    // Premium inactiva: the BE has no such reason, so it says so instead of showing a number.
    await expect(kpiValue("premium_inactive")).toHaveText("No disponible aún");
    await expect(page.getByTestId("attention-group-premium_inactive-unavailable")).toContainText("No disponible aún");
    await expect(page.getByTestId("attention-kpi-past_due")).toContainText("Monto por cobrar: No disponible aún");

    const order = await page
      .locator('[data-testid="attention-groups"] > section')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("data-testid")));
    expect(order).toEqual([
      "attention-group-past_due",
      "attention-group-onboarding_stalled",
      "attention-group-unconfirmed_email",
      "attention-group-premium_inactive",
      "attention-group-no_action_after_signup",
    ]);

    await expect(page.getByTestId("attention-group-past_due-count")).toHaveText("2");
    await expect(page.getByTestId("attention-group-unconfirmed_email-count")).toHaveText("2");
    await expect(page.getByTestId("attention-group-no_action_after_signup-count")).toHaveText("2");
    await expect(page.getByTestId("attention-group-past_due")).toContainText("Acción sugerida: enviar recordatorio de pago");

    // Rows keep the BE order inside a group and carry a dot of the group's colour.
    const pastDueRows = page.getByTestId("attention-group-past_due").getByTestId("attention-page-row");
    await expect(pastDueRows).toHaveCount(2);
    await expect(pastDueRows.nth(0)).toContainText("marta.silva@example.com");
    await expect(pastDueRows.nth(1)).toContainText("juliana.p@example.com");
    await expect(pastDueRows.nth(0).locator('[data-status="past_due"]')).toHaveCount(1);
    await expect(
      page.getByTestId("attention-group-onboarding_stalled").getByTestId("attention-page-row"),
    ).toContainText("Onboarding detenido en la pregunta 7 de 18");
    const noAction = page.getByTestId("attention-group-no_action_after_signup");
    await expect(noAction).toContainText("Registrada hace más de 24 h sin actividad");
    await expect(noAction).toContainText("Abrió el pago pero no lo completó (2 intentos)");
    await expect(page.getByTestId("attention-page-row")).toHaveCount(7);
  });

  test("con 50 usuarias no afirma el total: «Las primeras 50»", async ({ page }) => {
    const many = Array.from({ length: 50 }, (_, i) =>
      listUser(`bulk-${i}`, `bulk${i}@example.com`, {
        subscriptionStatus: "past_due",
        attentionReason: "past_due",
      }),
    );
    await openAttention(page, { attention: many });
    await expect(page.getByTestId("admin-page-header")).toContainText("Las primeras 50 usuarias");
    await expect(page.getByTestId("admin-page-header")).toContainText("puede haber más");
    await expect(page.getByTestId("attention-kpis")).toContainText("sobre las primeras 50");
  });

  test("el rango de la lista no se dibuja (el endpoint no lo recibe)", async ({ page }) => {
    await openAttention(page);
    await expect(page.getByTestId("attention-groups")).toBeVisible();
    await expect(page.getByTestId("range-selector")).toHaveCount(0);
  });

  test("KPI informativos: sin enlace y con ⓘ que define el motivo", async ({ page }) => {
    await openAttention(page);
    const kpis = page.getByTestId("attention-kpis");
    await expect(kpis.getByRole("link")).toHaveCount(0);
    await page.getByTestId("attention-kpi-past_due-definition-trigger").hover();
    await expect(page.getByTestId("attention-kpi-past_due-definition")).toBeVisible();
    await expect(page.getByTestId("attention-kpi-past_due-definition")).toContainText("pago vencido");
  });
});

test.describe("Requieren atención — AC-2 cada fila abre la ficha con la alerta de su motivo", () => {
  const CASES: { id: string; kind: string; testId: string }[] = [
    { id: "u-past-due-1", kind: "past_due", testId: "attention-group-past_due" },
    { id: "u-stalled-1", kind: "onboarding_stalled", testId: "attention-group-onboarding_stalled" },
    { id: "u-unconf-1", kind: "unconfirmed_email", testId: "attention-group-unconfirmed_email" },
    { id: "u-idle-1", kind: "inactive_24h", testId: "attention-group-no_action_after_signup" },
    { id: "u-checkout-1", kind: "checkout_abandoned", testId: "attention-group-no_action_after_signup" },
  ];

  for (const item of CASES) {
    test(`clic en ${item.id}: ficha con alerta ${item.kind}`, async ({ page }) => {
      await openAttention(page);
      const row = page.getByTestId(item.testId).locator(`a[href$="user=${item.id}"]`);
      await row.click();
      await expect(page).toHaveURL(new RegExp(`${ATTENTION_PATH}\\?user=${item.id}$`));
      await expect(page.getByTestId("user-alert")).toHaveAttribute("data-alert-kind", item.kind);
      await expect(page.getByTestId("user-detail-breadcrumb")).toHaveText(
        /← Resumen\s*\/\s*Requieren atención\s*\/\s*Ficha/,
      );
    });
  }

  test("Enter abre la ficha y volver conserva la lista y el foco", async ({ page }) => {
    await openAttention(page);
    const link = page.getByTestId("attention-group-past_due").getByTestId("attention-page-row").first().getByRole("link");
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?user=u-past-due-1$/);
    await expect(page.getByTestId("user-alert")).toHaveAttribute("data-alert-kind", "past_due");

    await page.getByTestId("user-detail-breadcrumb").getByRole("link", { name: "Requieren atención" }).click();
    await expect(page).toHaveURL(new RegExp(`${ATTENTION_PATH}$`));
    await expect(page.getByTestId("attention-groups")).toBeVisible();
    await expect(page.getByTestId("user-panel")).toHaveCount(0);
  });

  test("cada fila es un solo enlace y no hay tr", async ({ page }) => {
    await openAttention(page);
    const rows = page.getByTestId("attention-page-row");
    await expect(rows).toHaveCount(7);
    for (let i = 0; i < 7; i++) {
      await expect(rows.nth(i).getByRole("link")).toHaveCount(1);
    }
    await expect(page.locator("tr")).toHaveCount(0);
  });

  test("Resumen: «Ver todas →» lleva a esta pantalla y el ítem Resumen sigue activo", async ({ page }) => {
    await seedAuthToken(page);
    await mockApi(page, { attention: USERS });
    await page.route((url) => url.pathname === "/admin/dashboard/stats", (route) =>
      fulfillJson(route, STATS),
    );
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("attention-view-all").click();
    await expect(page).toHaveURL(new RegExp(`${ATTENTION_PATH}$`));
    await expect(page.getByTestId("attention-groups")).toBeVisible();
    await expect(
      page.getByTestId("admin-sidebar").getByRole("link", { name: "Resumen" }),
    ).toHaveAttribute("aria-current", "page");
    await page.getByTestId("attention-back").click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
  });
});

test.describe("Requieren atención — AC-3 estado vacío", () => {
  test("sin usuarias: mensaje explícito y KPI en 0", async ({ page }) => {
    await openAttention(page, { attention: [] });
    await expect(page.getByTestId("attention-page-empty")).toContainText("Ninguna usuaria requiere atención ahora");
    await expect(page.getByTestId("admin-page-header")).toContainText("Ninguna usuaria necesita una acción del equipo ahora");
    await expect(page.getByTestId("attention-kpi-past_due-value")).toHaveText("0");
    await expect(page.getByTestId("attention-kpi-no_action_after_signup-value")).toHaveText("0");
    await expect(page.getByTestId("attention-groups")).toHaveCount(0);
  });
});

test.describe("Requieren atención — carga y error", () => {
  test("mientras responde: esqueleto por bloque", async ({ page }) => {
    await seedAuthToken(page);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isAttention, async (route) => {
      await gate;
      await fulfillJson(route, USERS);
    });
    await page.goto(`${BASE_URL}${ATTENTION_PATH}`);
    await expect(page.getByTestId("attention-page-loading")).toBeVisible();
    await expect(page.getByTestId("attention-kpis-loading")).toBeVisible();
    await expect(page.getByTestId("attention-groups-loading")).toBeVisible();
    release();
    await expect(page.getByTestId("attention-groups")).toBeVisible();
    await expect(page.getByTestId("attention-page-loading")).toHaveCount(0);
  });

  test("error: mensaje y Reintentar que vuelve a pedir", async ({ page }) => {
    await seedAuthToken(page);
    let failing = true;
    let calls = 0;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isAttention, (route) => {
      calls += 1;
      return failing ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, USERS);
    });
    await page.goto(`${BASE_URL}${ATTENTION_PATH}`);
    const error = page.getByTestId("attention-page-error");
    await expect(error).toContainText("No pudimos cargar las usuarias que requieren atención.");
    await expect(page.getByTestId("attention-groups")).toHaveCount(0);
    const callsBeforeRetry = calls;
    failing = false;
    await error.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("attention-groups")).toBeVisible();
    expect(calls).toBeGreaterThan(callsBeforeRetry);
  });
});

test.describe("Requieren atención — acceso por rol", () => {
  test("una revisora médica sin rol admin no entra: va a Contenido", async ({ page }) => {
    await seedAuthToken(page, ["medical_reviewer"]);
    await mockApi(page, { attention: USERS });
    await page.goto(`${BASE_URL}${ATTENTION_PATH}`);
    await expect(page).toHaveURL(/\/admin\/content/);
    await expect(page.getByTestId("attention-groups")).toHaveCount(0);
  });

  test("sin sesión vuelve al login", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}${ATTENTION_PATH}`);
    await expect(page).toHaveURL(/\/admin$/);
  });
});

for (const width of [768, 375]) {
  test.describe(`Requieren atención — ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("sin overflow horizontal y con la lista apilada", async ({ page }) => {
      await openAttention(page);
      await expect(page.getByTestId("attention-groups")).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
      const kpis = await page.getByTestId("attention-kpis").boundingBox();
      const groups = await page.getByTestId("attention-groups").boundingBox();
      expect(kpis && groups).toBeTruthy();
      if (kpis && groups) expect(groups.y).toBeGreaterThanOrEqual(kpis.y + kpis.height - 1);
      await page.getByTestId("attention-page-row").first().getByRole("link").click();
      await expect(page.getByTestId("user-alert")).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
    });
  });
}
