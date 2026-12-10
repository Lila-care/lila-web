import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";

// KAN-222 — Resumen (Figma 1213:14). Every API call is mocked with exact-path matchers.

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

function fakeIdToken(): string {
  const encode = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  const payload = {
    sub: "admin-e2e",
    exp: Math.floor(Date.now() / 1000) + 3600,
    email: "admin@lila.app",
  };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.fakesignature`;
}

async function seedAuthToken(page: Page) {
  await page.goto(BASE_URL);
  await page.evaluate(
    (t) => localStorage.setItem("lila_id_token", t),
    fakeIdToken(),
  );
}

const isStats = (url: URL) => url.pathname === "/admin/dashboard/stats";
const isRecent = (url: URL) => url.pathname === "/admin/dashboard/users/recent";
const isAttention = (url: URL) =>
  url.pathname === "/admin/dashboard/users/attention";

const isEmailSummary = (url: URL) =>
  url.pathname === "/admin/email-campaigns/nueva_version/summary";

const EMAIL_SUMMARY = {
  campaign: "nueva_version",
  total: 0,
  p1: { se_me_olvida: 0, no_se_que_hacer: 0, algo_no_funciona: 0, no_registro_diario: 0, otra: 0 },
  p2: { si: 0, no: 0, no_sabia: 0 },
  p3: { recordatorios_fase: 0, chat_lila: 0, contenido_aprende: 0, resumen_patrones: 0 },
  interviewAccepted: 0,
};

const RANGE = { days: 30, from: "2026-09-09", to: "2026-10-08" };

const STATS = {
  range: RANGE,
  newUsers: { total: 189, byDay: [{ date: "2026-10-01", count: 189 }] },
  activeUsers: { total: 143 },
  cycleReports: { total: 18, byDay: [{ date: "2026-10-01", count: 18 }] },
  conversations: { total: 30, byDay: [{ date: "2026-10-01", count: 30 }] },
  retention: { newUsersInRange: 189, returned: 80, rate: 80 / 189, unconfirmedCount: 3 },
  funnel: {
    registered: 189,
    confirmed: 170,
    onboardingStarted: 120,
    onboardingCompleted: 97,
    firstCycleReport: 80,
    firstConversation: 70,
    activeSubscription: 64,
  },
  subscriptions: {
    totalSubscribers: 70,
    byStatus: { active: 64, past_due: 9, canceled: 3 },
    byPlan: [
      { planId: "premium", planName: "Premium", count: 46 },
      { planId: "invited", planName: "Invited", count: 18 },
    ],
    mrrInCents: 486_000_000,
  },
  profileTiers: { bienestar: 61, clinico: 23 },
};

const ATTENTION_USER = {
  userId: "user-1",
  email: "marta.silva@example.com",
  createdAt: "2026-09-12T15:00:00.000Z",
  accountStatus: "confirmed",
  provider: "password",
  stage: "subscribed",
  onboarding: null,
  conversations: 2,
  cycleReports: 1,
  lastActivityAt: "2026-10-01T10:00:00.000Z",
  subscriptionStatus: "past_due",
  checkoutAttempts: 0,
  attentionReason: "past_due",
};

async function mockResumen(page: Page) {
  // Catch-all first (lowest priority): pages reached by navigation need not reach the real API.
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
  await page.route(isStats, (route) => fulfillJson(route, STATS));
  await page.route(isEmailSummary, (route) =>
    fulfillJson(route, EMAIL_SUMMARY),
  );
  await page.route(isRecent, (route) => fulfillJson(route, []));
  await page.route(isAttention, (route) =>
    fulfillJson(route, [ATTENTION_USER]),
  );
}

async function openResumen(page: Page) {
  await seedAuthToken(page);
  await mockResumen(page);
  await page.goto(`${BASE_URL}/admin/dashboard`);
  await expect(page.getByTestId("dashboard-content")).toBeVisible();
}

const INFORMATIVE_KPIS = [
  "kpi-new-users",
  "kpi-active-users",
  "kpi-activation",
  "kpi-retention",
  "kpi-mrr",
  "kpi-active-subscriptions",
  "kpi-conversion",
  "kpi-churn",
];

test.describe("Resumen — AC-1 bloques con los datos del dashboard", () => {
  test("encabezado, Salud de Lila, filas y Ingresos con las cifras del mock", async ({
    page,
  }) => {
    await openResumen(page);

    await expect(page.getByRole("heading", { name: "Resumen", level: 1 })).toBeVisible();
    await expect(page.getByTestId("admin-page-header")).toContainText(
      "¿Cómo va Lila? Crecimiento, activación, retención e ingresos",
    );
    await expect(
      page.getByTestId("admin-page-header").getByTestId("range-selector"),
    ).toBeVisible();

    const health = page.getByTestId("summary-health");
    await expect(health.getByRole("heading", { name: "Salud de Lila" })).toBeVisible();
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("189");
    await expect(page.getByTestId("kpi-active-users-value")).toHaveText("143");
    await expect(page.getByTestId("kpi-active-users")).toContainText("últimos 30 días");
    await expect(page.getByTestId("kpi-activation-value")).toHaveText(/51\s%/);
    await expect(page.getByTestId("kpi-activation")).toContainText(
      "97 de 189 nuevas se activaron",
    );
    await expect(page.getByTestId("kpi-retention-value")).toHaveText(/42\s%/);
    await expect(page.getByTestId("kpi-retention")).toContainText(
      "80 de 189 nuevas volvieron",
    );
    await expect(page.getByTestId("kpi-mrr-value")).toHaveText(/\$\s4\.860\.000/);
    await expect(page.getByTestId("kpi-mrr")).toContainText("64 suscriptoras activas");

    // Fila con el gráfico semanal y Requieren atención.
    await expect(page.getByTestId("summary-weekly")).toContainText(
      "Usuarias activas por semana",
    );
    const attention = page.getByTestId("attention-section");
    await expect(attention).toContainText("Requieren atención");
    await expect(page.getByTestId("attention-row")).toHaveCount(1);
    await expect(attention).toContainText("marta.silva@example.com");
    await expect(attention).toContainText("Pago vencido");
    await expect(page.getByTestId("attention-view-all")).toHaveText("Ver todas →");

    // Fila con Embudo general y ¿De dónde llegan?
    const funnel = page.getByTestId("funnel-section");
    await expect(funnel.getByRole("heading", { name: "Embudo general" })).toBeVisible();
    await expect(page.getByTestId("funnel-row-registered")).toContainText("Registradas");
    await expect(page.getByTestId("funnel-row-registered")).toContainText("189");
    await expect(page.getByTestId("funnel-row-registered")).toContainText("100 %");
    await expect(page.getByTestId("funnel-row-onboardingCompleted")).toContainText("Activadas");
    await expect(page.getByTestId("funnel-row-onboardingCompleted")).toContainText("97");
    await expect(page.getByTestId("funnel-row-onboardingCompleted")).toContainText("51 %");
    await expect(page.getByTestId("funnel-row-onboardingCompleted")).toContainText(
      "−92 no se activaron",
    );
    await expect(page.getByTestId("funnel-row-activeSubscription")).toContainText("Suscriptoras");
    await expect(page.getByTestId("funnel-row-activeSubscription")).toContainText("66 %");
    await expect(page.getByTestId("funnel-row-activeSubscription")).toContainText(
      "−33 siguen en Free",
    );
    await expect(page.getByTestId("summary-sources")).toContainText("¿De dónde llegan?");

    // Ingresos.
    const revenue = page.getByTestId("summary-revenue");
    await expect(revenue.getByRole("heading", { name: "Ingresos" })).toBeVisible();
    await expect(page.getByTestId("kpi-active-subscriptions-value")).toHaveText("64");
    await expect(page.getByTestId("kpi-active-subscriptions")).toContainText("Premium 46");
    await expect(page.getByTestId("kpi-active-subscriptions")).toContainText("Invited 18");
    await expect(page.getByTestId("kpi-conversion-value")).toHaveText(/34\s%/);
    await expect(page.getByTestId("kpi-conversion")).toContainText("64 de 189 registradas");
    await expect(page.getByTestId("kpi-past-due")).toContainText("Pagos vencidos");
    await expect(page.getByTestId("kpi-past-due")).toContainText("9");

    // Capacidades que ya existían siguen debajo de los bloques del diseño.
    await expect(page.getByTestId("tier-section")).toBeVisible();
    await expect(page.getByTestId("recent-users-section")).toBeVisible();
  });

  test("lo que el backend no entrega dice «No disponible aún», sin cifras inventadas", async ({
    page,
  }) => {
    await openResumen(page);

    await expect(page.getByTestId("summary-weekly-missing")).toContainText("No disponible aún");
    await expect(page.getByTestId("summary-sources-missing")).toContainText("No disponible aún");
    await expect(page.getByTestId("kpi-churn-value")).toHaveText("No disponible aún");
    await expect(page.getByTestId("attention-section")).toContainText("Total: No disponible aún");
    // Variación vs. periodo anterior: ningún KPI muestra flechas ni deltas.
    for (const id of INFORMATIVE_KPIS) {
      await expect(page.getByTestId(`${id}-variation-missing`)).toHaveText(
        "vs. periodo anterior: No disponible aún",
      );
    }
    await expect(page.getByTestId("dashboard-content")).not.toContainText("▲");
    await expect(page.getByTestId("dashboard-content")).not.toContainText("▼");
  });
});

test.describe("Resumen — AC-2 navegación con el filtro en la URL", () => {
  test("cada fila del embudo lleva a Usuarias con su etapa y el rango", async ({
    page,
  }) => {
    await openResumen(page);

    await page.getByTestId("funnel-row-registered").getByRole("link").click();
    await expect(page).toHaveURL(/\/admin\/users\?from=2026-09-09&to=2026-10-08$/);

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("funnel-row-onboardingCompleted").getByRole("link").click();
    await expect(page).toHaveURL(
      /\/admin\/users\?stage=onboarding_completed&from=2026-09-09&to=2026-10-08$/,
    );

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("funnel-row-activeSubscription").getByRole("link").click();
    await expect(page).toHaveURL(
      /\/admin\/users\?stage=subscribed&from=2026-09-09&to=2026-10-08$/,
    );

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("funnel-view-all").click();
    await expect(page).toHaveURL(/\/admin\/users\?from=2026-09-09&to=2026-10-08$/);
  });

  test("una fila de atención abre la ficha y «Ver todas» va a Requieren atención", async ({
    page,
  }) => {
    await openResumen(page);
    await page.route(
      (url) => url.pathname === "/admin/dashboard/users/user-1",
      (route) => fulfillJson(route, { ...ATTENTION_USER, tiers: [], timeline: [], stoppedAt: null, summary: { conversations: 0, cycleReports: 0, plan: null, subscriptionStatus: "past_due", lastPayment: null } }),
    );

    await page.getByTestId("attention-row").getByRole("link").click();
    await expect(page).toHaveURL(/\/admin\/dashboard\?user=user-1/);
    await page.goto(`${BASE_URL}/admin/dashboard`);

    await page.getByTestId("attention-view-all").click();
    await expect(page).toHaveURL(/\/admin\/dashboard\/attention$/);
  });

  test("«Pagos vencidos» lleva a Planes y pagos, con clic y con Enter", async ({
    page,
  }) => {
    await openResumen(page);

    await page.getByTestId("kpi-past-due").click();
    await expect(page).toHaveURL(/\/admin\/plans$/);

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("kpi-past-due").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/admin\/plans$/);
  });

  test("las filas del embudo y de atención se activan con Enter", async ({
    page,
  }) => {
    await openResumen(page);

    await page.getByTestId("funnel-row-onboardingCompleted").getByRole("link").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/admin\/users\?stage=onboarding_completed/);

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("attention-row").getByRole("link").focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/admin\/dashboard\?user=user-1/);
  });
});

test.describe("Resumen — AC-3 los KPI informativos no son enlaces", () => {
  test("sin enlace, sin hover y con ⓘ que explica la métrica", async ({
    page,
  }) => {
    await openResumen(page);

    for (const id of INFORMATIVE_KPIS) {
      const kpi = page.getByTestId(id);
      await kpi.scrollIntoViewIfNeeded();
      await expect(kpi.getByRole("link")).toHaveCount(0);
      await expect(kpi).toHaveCSS("cursor", "default");

      const snapshot = () =>
        kpi.evaluate((el) => {
          const style = getComputedStyle(el);
          return [style.backgroundColor, style.borderTopColor, style.boxShadow].join("|");
        });
      const before = await snapshot();
      await kpi.hover({ position: { x: 4, y: 30 } });
      expect(await snapshot()).toBe(before);
    }
  });

  test("el ⓘ muestra la definición con el mouse y con el teclado", async ({
    page,
  }) => {
    await openResumen(page);

    const trigger = page.getByTestId("kpi-activation-definition-trigger");
    const tip = page.getByTestId("kpi-activation-definition");
    await expect(tip).toBeHidden();
    await trigger.hover();
    await expect(tip).toBeVisible();
    await expect(tip).toContainText("porcentaje que terminó el onboarding");

    await page.getByTestId("kpi-mrr-definition-trigger").focus();
    await expect(page.getByTestId("kpi-mrr-definition")).toBeVisible();
    await expect(page.getByTestId("kpi-mrr-definition")).toContainText(
      "suma del precio de las suscripciones activas",
    );
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("kpi-mrr-definition")).toBeHidden();

    // Tab llega al ⓘ del KPI siguiente.
    await page.getByTestId("kpi-new-users-definition-trigger").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByTestId("kpi-active-users-definition-trigger")).toBeFocused();
    await expect(page.getByTestId("kpi-active-users-definition")).toBeVisible();
  });
});

test.describe("Resumen — 375px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("sin overflow horizontal y con los bloques apilados", async ({ page }) => {
    await openResumen(page);

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(375);
    const attention = await page.getByTestId("attention-section").boundingBox();
    const funnel = await page.getByTestId("funnel-section").boundingBox();
    expect(attention && funnel).toBeTruthy();
    if (attention && funnel) {
      expect(funnel.y).toBeGreaterThan(attention.y + attention.height - 1);
    }
  });
});

const BLOCK_KEYS = ["health", "weekly", "attention", "funnel", "sources", "revenue"];

const ZERO_STATS = {
  ...STATS,
  newUsers: { total: 0, byDay: [] },
  activeUsers: { total: 0 },
  cycleReports: { total: 0, byDay: [] },
  conversations: { total: 0, byDay: [] },
  retention: { newUsersInRange: 0, returned: 0, rate: 0, unconfirmedCount: 0 },
  funnel: {
    registered: 0,
    confirmed: 0,
    onboardingStarted: 0,
    onboardingCompleted: 0,
    firstCycleReport: 0,
    firstConversation: 0,
    activeSubscription: 0,
  },
  subscriptions: {
    totalSubscribers: 0,
    byStatus: { active: 0, past_due: 0, canceled: 0 },
    byPlan: [],
    mrrInCents: 0,
  },
};

test.describe("Resumen — AC-4 estados de cada bloque", () => {
  test("carga: cada bloque muestra su título y su propio esqueleto, y se reemplaza al llegar los datos", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockResumen(page);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isStats, async (route) => {
      await gate;
      await fulfillJson(route, STATS);
    });

    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("dashboard-loading")).toBeVisible();
    for (const key of BLOCK_KEYS) {
      await expect(page.getByTestId(`summary-${key}-loading`)).toBeAttached();
      await expect(page.getByTestId(`summary-${key}-block`)).toBeVisible();
    }
    await expect(page.getByTestId("summary-health-block")).toContainText("Salud de Lila");
    await expect(page.getByTestId("summary-revenue-block")).toContainText("Ingresos");
    await expect(page.getByTestId("dashboard-content")).toHaveCount(0);

    release();
    await expect(page.getByTestId("dashboard-content")).toBeVisible();
    await expect(page.getByTestId("dashboard-loading")).toHaveCount(0);
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("189");
  });

  test("error de stats: error global y uno por bloque, y Reintentar recupera todo", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockResumen(page);
    let shouldFail = true;
    await page.route(isStats, (route) =>
      shouldFail
        ? fulfillJson(route, { message: "Internal error" }, 500)
        : fulfillJson(route, STATS),
    );

    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("dashboard-error")).toContainText(
      "No pudimos cargar el dashboard.",
    );
    for (const key of BLOCK_KEYS) {
      await expect(page.getByTestId(`summary-${key}-error`)).toBeVisible();
      await expect(
        page.getByTestId(`summary-${key}-error`).getByRole("button", { name: "Reintentar" }),
      ).toBeVisible();
    }
    await expect(page.getByTestId("summary-funnel-error")).toContainText(
      "No pudimos cargar «Embudo general».",
    );

    shouldFail = false;
    await page
      .getByTestId("summary-revenue-error")
      .getByRole("button", { name: "Reintentar" })
      .click();

    await expect(page.getByTestId("dashboard-content")).toBeVisible();
    await expect(page.getByTestId("dashboard-error")).toHaveCount(0);
    await expect(page.getByTestId("dashboard-block-errors")).toHaveCount(0);
    await expect(page.getByTestId("kpi-mrr-value")).toHaveText(/\$\s4\.860\.000/);
  });

  test("error de Requieren atención: sólo ese bloque falla y reintenta por su cuenta", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockResumen(page);
    let shouldFail = true;
    await page.route(isAttention, (route) =>
      shouldFail
        ? fulfillJson(route, { message: "Internal error" }, 500)
        : fulfillJson(route, [ATTENTION_USER]),
    );

    await page.goto(`${BASE_URL}/admin/dashboard`);

    const error = page.getByTestId("attention-error");
    await expect(error).toContainText(
      "No pudimos cargar las usuarias que requieren atención.",
    );
    // El resto del Resumen sigue en pie.
    await expect(page.getByTestId("dashboard-error")).toHaveCount(0);
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("189");
    await expect(page.getByTestId("funnel-row-registered")).toBeVisible();

    shouldFail = false;
    await error.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("attention-row")).toHaveCount(1);
    await expect(page.getByTestId("attention-error")).toHaveCount(0);
  });

  test("vacío: stats en cero y nadie en atención muestran un mensaje por bloque, nunca un bloque en blanco", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockResumen(page);
    await page.route(isStats, (route) => fulfillJson(route, ZERO_STATS));
    await page.route(isAttention, (route) => fulfillJson(route, []));

    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("summary-health-empty")).toContainText(
      "Todavía no hay actividad en los últimos 30 días",
    );
    await expect(page.getByTestId("summary-weekly-empty")).toContainText(
      "Nadie estuvo activa en los últimos 30 días.",
    );
    await expect(page.getByTestId("attention-empty")).toHaveText("Nadie requiere atención");
    await expect(page.getByTestId("funnel-empty")).toContainText(
      "Nadie se registró en los últimos 30 días.",
    );
    // Sin canal de registro en el backend, «¿De dónde llegan?» no tiene datos que mostrar.
    await expect(page.getByTestId("summary-sources-missing")).toContainText("No disponible aún");
    await expect(page.getByTestId("summary-revenue-empty")).toContainText(
      "Todavía no hay suscripciones",
    );
    // Sin cifras engañosas: retención y activación ausentes, no «0 %».
    await expect(
      page.getByTestId("kpi-activation-value").getByTestId("missing-value"),
    ).toBeVisible();
    await expect(page.getByTestId("kpi-conversion-value").getByTestId("missing-value")).toBeVisible();
  });

  test("el aviso de cambio de rango sigue funcionando (aria-live)", async ({ page }) => {
    await seedAuthToken(page);
    await mockResumen(page);
    await page.route(isStats, (route) => {
      const days = Number(new URL(route.request().url()).searchParams.get("days") ?? "30");
      return fulfillJson(route, { ...STATS, range: { ...RANGE, days } });
    });
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("dashboard-content")).toBeVisible();
    await page.getByTestId("range-selector").click();
    await page.getByRole("option", { name: "7 días" }).click();
    await expect(page.getByTestId("dashboard-live-region")).toHaveText(
      "Mostrando datos de los últimos 7 días.",
    );
  });
});
