import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";

// Dashboard v3 + Usuarias v3 ("usuarias visibles"): every API call is mocked, nothing hits ms-lila.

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

// Exact-path matchers: the glob `/admin/dashboard/users*` would also swallow /recent,
// /attention and /:userId.
const isUsersList = (url: URL) => url.pathname === "/admin/dashboard/users";
const isRecent = (url: URL) => url.pathname === "/admin/dashboard/users/recent";
const isAttention = (url: URL) =>
  url.pathname === "/admin/dashboard/users/attention";
const isUserDetail = (url: URL) =>
  /^\/admin\/dashboard\/users\/(?!recent$|attention$)[^/]+$/.test(url.pathname);

// The page also asks for one-row pages (limit=1) to count each state; only the list's own
// requests (limit=20) are tracked here.
function recordListPage(requests: URL[], url: URL) {
  if (url.searchParams.get("limit") === "20") requests.push(url);
}

const RANGE = { days: 30, from: "2026-09-09", to: "2026-10-08" };

function buildStats(overrides: Record<string, unknown> = {}) {
  const zero = RANGE.days;
  void zero;
  return {
    range: RANGE,
    newUsers: { total: 12, byDay: [{ date: "2026-10-01", count: 12 }] },
    activeUsers: { total: 40 },
    cycleReports: { total: 18, byDay: [{ date: "2026-10-01", count: 18 }] },
    conversations: { total: 30, byDay: [{ date: "2026-10-01", count: 30 }] },
    retention: { newUsersInRange: 12, returned: 6, rate: 0.5, unconfirmedCount: 3 },
    funnel: {
      registered: 100,
      confirmed: 80,
      onboardingStarted: 60,
      onboardingCompleted: 40,
      firstCycleReport: 20,
      firstConversation: 10,
      activeSubscription: 5,
    },
    subscriptions: {
      totalSubscribers: 0,
      byStatus: { active: 0, past_due: 0, canceled: 0 },
      byPlan: [],
      mrrInCents: 0,
    },
    profileTiers: { bienestar: 0, clinico: 0 },
    ...overrides,
  };
}

function buildUser(overrides: Record<string, unknown> = {}) {
  return {
    userId: "user-1",
    email: "usuaria@example.com",
    createdAt: "2026-09-12T15:00:00.000Z",
    accountStatus: "confirmed",
    provider: "password",
    stage: "onboarding_completed",
    onboarding: null,
    conversations: 2,
    cycleReports: 1,
    lastActivityAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    subscriptionStatus: "none",
    checkoutAttempts: 0,
    attentionReason: null,
    ...overrides,
  };
}

function buildTimeline(reached: string[], detail?: string) {
  const keys = [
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
  return keys.map((key) => ({
    key,
    reachedAt: reached.includes(key) ? "2026-10-07T14:16:00.000Z" : null,
    ...(key === "onboarding_question_reached" && detail ? { detail } : {}),
  }));
}

function buildDetail(
  overrides: Record<string, unknown> = {},
  reached: string[] = ["registered", "confirmed", "onboarding_started"],
  stoppedAt: string | null = "onboarding_question_reached",
) {
  return {
    ...buildUser({
      stage: "onboarding_in_progress",
      onboarding: {
        currentQuestionIndex: 7,
        totalQuestions: 18,
        startedAt: "2026-10-07T14:00:00.000Z",
        updatedAt: "2026-10-07T14:16:00.000Z",
      },
      attentionReason: "onboarding_stalled",
    }),
    tiers: [],
    timeline: buildTimeline(reached, "7/18"),
    stoppedAt,
    summary: {
      conversations: 2,
      cycleReports: 0,
      plan: null,
      subscriptionStatus: "none",
      lastPayment: null,
    },
    ...overrides,
  };
}

function page1(data: unknown[], total = data.length, totalPages = 1) {
  return { data, total, page: 1, limit: 20, totalPages };
}

interface DashboardMocks {
  recent?: unknown[];
  attention?: unknown[];
  stats?: Record<string, unknown>;
}

async function mockDashboard(page: Page, mocks: DashboardMocks = {}) {
  await page.route(`${API_URL}/admin/dashboard/stats*`, (route) =>
    fulfillJson(route, buildStats(mocks.stats)),
  );
  await page.route(isRecent, (route) => fulfillJson(route, mocks.recent ?? []));
  await page.route(isAttention, (route) =>
    fulfillJson(route, mocks.attention ?? []),
  );
}

async function expectNoHorizontalOverflow(page: Page, width: number) {
  const scrollWidth = await page.evaluate(
    () => document.documentElement.scrollWidth,
  );
  expect(scrollWidth).toBeLessThanOrEqual(width);
}

test.describe("Dashboard v3 — embudo y atención", () => {
  test("embudo — 3 pasos con % del paso anterior y link al filtro por etapa", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    const listRequests: URL[] = [];
    await page.route(isUsersList, (route) => {
      recordListPage(listRequests, new URL(route.request().url()));
      return fulfillJson(route, page1([buildUser()]));
    });

    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("funnel-section")).toBeVisible();
    await expect(page.locator('[data-testid^="funnel-row-"]')).toHaveCount(3);
    await expect(page.getByTestId("funnel-row-registered")).toContainText("100 %");
    await expect(page.getByTestId("funnel-row-onboardingCompleted")).toContainText("40 %");
    await expect(page.getByTestId("funnel-row-onboardingCompleted")).toContainText(
      "−60 no se activaron",
    );
    await expect(page.getByTestId("funnel-row-activeSubscription")).toContainText(
      "Suscriptoras",
    );
    await expect(
      page.getByRole("heading", { name: "Embudo general" }),
    ).toBeVisible();
    await expect(page.getByTestId("funnel-section")).toContainText(
      /Registradas en los últimos \d+ días/,
    );

    await page.getByTestId("funnel-row-onboardingCompleted").getByRole("link").click();

    await expect(page).toHaveURL(
      /\/admin\/users\?stage=onboarding_completed&from=2026-09-09&to=2026-10-08/,
    );
    await expect(page.getByTestId("user-row")).toHaveCount(1);
    expect(listRequests.at(-1)?.searchParams.get("stage")).toBe(
      "onboarding_completed",
    );
    expect(listRequests.at(-1)?.searchParams.get("from")).toBe("2026-09-09");
    // El select de etapa refleja el filtro (estado "aplicado").
    await expect(page.getByTestId("users-stage-filter")).toContainText(
      "Onboarding completo",
    );
  });

  test("Embudo — Registradas lleva a Usuarias con el rango (from/to)", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    await page.route(isUsersList, (route) =>
      fulfillJson(route, page1([buildUser()])),
    );

    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("funnel-row-registered").getByRole("link").click();
    await expect(page).toHaveURL(/\/admin\/users\?from=2026-09-09&to=2026-10-08$/);
    await expect(page.getByTestId("user-row")).toHaveCount(1);
  });

  test("definición de 'activa' accesible por foco (KPIs informativos, sin enlace)", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("kpi-active-users").getByRole("link")).toHaveCount(0);
    await expect(page.getByTestId("kpi-active-users-definition")).toBeHidden();
    await page.getByTestId("kpi-active-users-definition-trigger").focus();
    await expect(page.getByTestId("kpi-active-users-definition")).toContainText(
      "escribieron a Lila o registraron un ciclo",
    );
    // WCAG 1.4.13: Escape descarta el tooltip sin mover el foco.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("kpi-active-users-definition")).toBeHidden();
    await expect(page.getByTestId("kpi-active-users-definition-trigger")).toBeFocused();
  });

  test("atención → detalle — razones en español, pista de typo y panel con 'Se detuvo acá'", async ({
    page,
  }) => {
    await seedAuthToken(page);
    await mockDashboard(page, {
      attention: [
        buildDetail({ userId: "user-1", email: "camila@example.com" }),
        buildUser({
          userId: "user-2",
          email: "typo@gmail.con",
          accountStatus: "unconfirmed",
          stage: "unconfirmed",
          attentionReason: "unconfirmed_email",
        }),
        buildUser({
          userId: "user-3",
          email: "pago@example.com",
          stage: "onboarding_completed",
          checkoutAttempts: 2,
          attentionReason: "checkout_abandoned",
        }),
      ],
    });
    await page.route(isUserDetail, (route) => fulfillJson(route, buildDetail()));

    await page.goto(`${BASE_URL}/admin/dashboard`);

    const rows = page.getByTestId("attention-row");
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("Onboarding detenido en la pregunta 7 de 18");
    await expect(rows.nth(1)).toContainText("Email sin confirmar");
    await expect(rows.nth(1)).toContainText("¿posible error de tipeo?");
    await expect(rows.nth(2)).toContainText("Abrió el pago pero no lo completó (2 intentos)");
    await expect(page.getByTestId("attention-section")).not.toContainText("onboarding_stalled");
    // Status dot per reason: stalled = onboarding, unconfirmed = unconfirmed, checkout = at_risk.
    await expect(rows.nth(0).locator('[data-status="onboarding"]')).toHaveCount(1);
    await expect(rows.nth(1).locator('[data-status="unconfirmed"]')).toHaveCount(1);
    await expect(rows.nth(2).locator('[data-status="at_risk"]')).toHaveCount(1);
    // "Ver todas →" lives under the list; the total is not invented (BE returns only the first N).
    await expect(page.getByTestId("attention-view-all")).toHaveText("Ver todas →");
    await expect(page.getByTestId("attention-section")).toContainText("Las primeras 3");

    await rows.nth(0).getByRole("link").click();

    await expect(page).toHaveURL(/\/admin\/dashboard\?user=user-1/);
    const panel = page.getByTestId("user-panel");
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Todavía no completó el onboarding");
    await expect(panel).toContainText("7 de 18");
    await expect(panel).toContainText("Ingresó con contraseña");
    await expect(page.getByTestId("user-panel-meta")).toContainText("Sin tiers aún");
    await expect(page.getByTestId("user-panel-meta")).not.toContainText("Registrada el");
    // La ficha es una página (sin scrim); el volver del breadcrumb nombra de dónde se vino.
    await expect(page.getByTestId("user-panel-scrim")).toHaveCount(0);
    await expect(page.getByTestId("user-detail-back")).toContainText("← Resumen");
    await expect(page.getByTestId("recent-users-view-all")).toHaveText(
      "Ver todas las usuarias ›",
    );
    // «Se detuvo acá» y «Aún no» pasaron del timeline al progreso de activación.
    await expect(page.getByTestId("activation-step-onboarding")).toHaveAttribute("data-state", "stopped");
    await expect(page.getByTestId("activation-step-onboarding")).toContainText("Onboarding · pregunta 7");
    await expect(page.getByTestId("activation-step-first_cycle_report")).toHaveAttribute("data-state", "pending");
    await expect(page.getByTestId("timeline-registered")).toContainText("7 oct · 09:16");
    await expect(page.getByTestId("user-panel-privacy")).toContainText("No incluye el contenido");

    // Escape vuelve a la lista y devuelve el foco a la fila de origen.
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(rows.nth(0).getByRole("link")).toBeFocused();
  });

  test("atención — estado vacío 'Nadie requiere atención'", async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("attention-empty")).toHaveText("Nadie requiere atención");
  });

  test("atención — error con reintento", async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    let fail = true;
    await page.route(isAttention, (route) =>
      fail
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, [buildDetail()]),
    );
    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("attention-error")).toBeVisible();
    fail = false;
    await page.getByTestId("attention-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("attention-row")).toHaveCount(1);
  });

  test("recientes — abre el panel desde el dashboard", async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page, { recent: [buildUser({ userId: "user-9" })] });
    await page.route(isUserDetail, (route) =>
      fulfillJson(route, buildDetail({ userId: "user-9", stage: "onboarding_completed", onboarding: null }, ["registered", "confirmed", "onboarding_started", "onboarding_question_reached", "onboarding_completed"], "first_cycle_report")),
    );
    await page.goto(`${BASE_URL}/admin/dashboard`);

    await page.getByTestId("recent-user-row").getByRole("link").click();

    await expect(page).toHaveURL(/\?user=user-9/);
    // Hito posterior al onboarding: pendiente, pero NO se marca como detenida en el onboarding.
    await expect(page.getByTestId("activation-step-first_cycle_report")).toHaveAttribute("data-state", "pending");
    await expect(page.getByTestId("activation-step-onboarding")).toHaveAttribute("data-state", "done");
    await expect(page.getByTestId("user-panel")).not.toContainText("Se detuvo acá");
    await expect(page.getByTestId("user-panel-onboarding-note")).toHaveCount(0);
    // La lista del Resumen sigue montada (oculta) y la fila abierta queda marcada.
    await expect(page.getByTestId("recent-user-row")).toHaveAttribute("data-selected", "true");
    await expect(page.getByTestId("user-panel-scrim")).toHaveCount(0);
    // Escape vuelve al Resumen y el foco vuelve al link de la fila.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("user-panel")).toHaveCount(0);
    await expect(page.getByTestId("recent-user-row").getByRole("link")).toBeFocused();
  });

  test("viewport 768 y 375 — embudo y atención apilados, sin overflow", async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page, {
      attention: [buildDetail({ email: "una-direccion-de-correo-muy-larga-para-probar@example.com" })],
      recent: [buildUser({ email: "otra-direccion-de-correo-muy-larga-para-probar@example.com" })],
    });

    for (const width of [768, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${BASE_URL}/admin/dashboard`);
      await expect(page.getByTestId("attention-row")).toHaveCount(1);
      const funnel = await page.getByTestId("funnel-section").boundingBox();
      const attention = await page.getByTestId("attention-section").boundingBox();
      expect(funnel && attention).toBeTruthy();
      if (funnel && attention) expect(funnel.y).toBeGreaterThan(attention.y + attention.height - 1);
      await expectNoHorizontalOverflow(page, width);
    }
  });
});

test.describe("Usuarias v3 — lista, filtros y panel", () => {
  test("lista — etapa, estado de cuenta y fecha en español, sin enums crudos", async ({ page }) => {
    await seedAuthToken(page);
    await page.route(isUsersList, (route) =>
      fulfillJson(
        route,
        page1([
          buildUser({ userId: "u1", email: "a@example.com", stage: "subscribed" }),
          buildUser({
            userId: "u2",
            email: "b@example.com",
            stage: "onboarding_in_progress",
            onboarding: { currentQuestionIndex: 3, totalQuestions: 18, startedAt: "2026-10-01T10:00:00.000Z", updatedAt: "2026-10-01T10:00:00.000Z" },
          }),
          buildUser({ userId: "u3", email: undefined, stage: "unconfirmed", accountStatus: "unconfirmed" }),
        ]),
      ),
    );

    await page.goto(`${BASE_URL}/admin/users`);

    const rows = page.getByTestId("user-row");
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0).getByTestId("status-badge-active")).toHaveText("Activa");
    await expect(rows.nth(1).getByTestId("status-badge-onboarding")).toHaveText("En onboarding");
    await expect(rows.nth(1)).toContainText("3 de 18");
    await expect(rows.nth(2)).toContainText("Sin email");
    await expect(rows.nth(2).getByTestId("status-badge-unconfirmed")).toHaveText("Sin confirmar");
    await expect(page.getByTestId("users-list")).not.toContainText("onboarding_in_progress");
    await expect(page.getByTestId("users-count")).toHaveText("Mostrando 1–3 de 3");
    // Una sola cosa focusable por fila.
    await expect(rows.nth(0).locator("a, button")).toHaveCount(1);
  });

  test("filtros en la URL — etapa, búsqueda, ordenar y 'Limpiar'", async ({ page }) => {
    await seedAuthToken(page);
    const requests: URL[] = [];
    await page.route(isUsersList, (route) => {
      recordListPage(requests, new URL(route.request().url()));
      return fulfillJson(route, page1([buildUser()]));
    });

    await page.goto(`${BASE_URL}/admin/users?stage=subscribed&search=ana&sort=email&order=asc&page=2`);
    await expect(page.getByTestId("user-row")).toHaveCount(1);

    const first = requests.at(-1);
    expect(first?.searchParams.get("stage")).toBe("subscribed");
    expect(first?.searchParams.get("search")).toBe("ana");
    expect(first?.searchParams.get("sort")).toBe("email");
    expect(first?.searchParams.get("order")).toBe("asc");
    expect(first?.searchParams.get("page")).toBe("2");
    await expect(page.getByTestId("users-search")).toHaveValue("ana");
    await expect(page.getByTestId("users-stage-filter")).toContainText("Con plan");

    await page.getByTestId("users-clear-filters").click();

    await expect(page).toHaveURL(/\/admin\/users\?sort=email&order=asc$/);
    await expect(page.getByTestId("users-search")).toHaveValue("");
    await expect(page.getByTestId("users-clear-filters")).toHaveCount(0);
  });

  test("elegir etapa desde el select actualiza URL y pedido", async ({ page }) => {
    await seedAuthToken(page);
    const requests: URL[] = [];
    await page.route(isUsersList, (route) => {
      recordListPage(requests, new URL(route.request().url()));
      return fulfillJson(route, page1([buildUser()]));
    });
    await page.goto(`${BASE_URL}/admin/users`);
    await expect(page.getByTestId("user-row")).toHaveCount(1);

    await page.getByTestId("users-stage-filter").click();
    await page.getByRole("option", { name: "Sin confirmar" }).click();

    await expect(page).toHaveURL(/stage=unconfirmed/);
    await expect.poll(() => requests.at(-1)?.searchParams.get("stage")).toBe("unconfirmed");
  });

  test("sin resultados — mensaje y link 'Limpiar filtros'", async ({ page }) => {
    await seedAuthToken(page);
    await page.route(isUsersList, (route) => {
      const stage = new URL(route.request().url()).searchParams.get("stage");
      return fulfillJson(route, stage ? page1([]) : page1([buildUser()]));
    });
    await page.goto(`${BASE_URL}/admin/users?stage=subscribed`);

    await expect(page.getByTestId("users-no-results")).toContainText("Sin resultados");
    await page.getByTestId("users-no-results-clear").click();

    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.getByTestId("user-row")).toHaveCount(1);
  });

  test("estado vacío (sin filtros) y error con reintento", async ({ page }) => {
    await seedAuthToken(page);
    let mode: "error" | "empty" = "error";
    await page.route(isUsersList, (route) =>
      mode === "error"
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, page1([])),
    );
    await page.goto(`${BASE_URL}/admin/users`);

    await expect(page.getByTestId("users-error")).toBeVisible();
    mode = "empty";
    await page.getByTestId("users-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("users-empty")).toContainText("Todavía no hay usuarias");
    await expect(page.getByTestId("users-no-results")).toHaveCount(0);
  });

  test("paginación — Siguiente pide la página 2 y queda en la URL", async ({ page }) => {
    await seedAuthToken(page);
    const requests: URL[] = [];
    await page.route(isUsersList, (route) => {
      const url = new URL(route.request().url());
      recordListPage(requests, url);
      return fulfillJson(route, { ...page1([buildUser()], 45, 3), page: Number(url.searchParams.get("page")) });
    });
    await page.goto(`${BASE_URL}/admin/users`);
    await expect(page.getByTestId("users-pagination")).toContainText("Página 1 de 3");

    await page.getByTestId("users-next-page").click();

    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByTestId("users-pagination")).toContainText("Página 2 de 3");
    expect(requests.at(-1)?.searchParams.get("page")).toBe("2");
  });

  test("cuenta sin onboarding — panel con nota, estado de cuenta y sin contenido de chats", async ({ page }) => {
    await seedAuthToken(page);
    await page.route(isUsersList, (route) =>
      fulfillJson(route, page1([buildUser({ userId: "u1", stage: "unconfirmed", accountStatus: "unconfirmed", email: "x@gmail.con" })])),
    );
    await page.route(isUserDetail, (route) =>
      fulfillJson(
        route,
        buildDetail(
          { userId: "u1", email: "x@gmail.con", stage: "unconfirmed", accountStatus: "unconfirmed", provider: "google", onboarding: null, attentionReason: "unconfirmed_email" },
          ["registered"],
          "confirmed",
        ),
      ),
    );
    await page.goto(`${BASE_URL}/admin/users`);

    await page.getByTestId("user-row").getByRole("link").click();

    const panel = page.getByTestId("user-panel");
    await expect(panel).toContainText("Todavía no completó el onboarding");
    await expect(panel).toContainText("Ingresó con Google");
    await expect(panel).toContainText("Sin confirmar");
    await expect(page.getByTestId("user-panel-typo")).toContainText("¿posible error de tipeo?");
    await expect(page.getByTestId("activation-step-confirmed")).toHaveAttribute("data-state", "stopped");
    await expect(panel).not.toContainText("unconfirmed");

    // El «← Usuarias» del breadcrumb también vuelve y conserva los filtros de la lista.
    await page.getByTestId("user-detail-back").click();
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(/\/admin\/users$/);
  });

  test("panel — resumen de suscriptora, carga, 404 y error con reintento", async ({ page }) => {
    await seedAuthToken(page);
    await page.route(isUsersList, (route) => fulfillJson(route, page1([buildUser({ userId: "u1" })])));
    let mode: "ok" | "404" | "500" = "ok";
    await page.route(isUserDetail, async (route) => {
      if (mode === "404") return fulfillJson(route, { message: "Not Found" }, 404);
      if (mode === "500") return fulfillJson(route, { message: "boom" }, 500);
      return fulfillJson(
        route,
        buildDetail(
          {
            stage: "subscribed",
            onboarding: null,
            attentionReason: null,
            summary: {
              conversations: 12,
              cycleReports: 4,
              plan: { planId: "p1", name: "Mensual" },
              subscriptionStatus: "past_due",
              lastPayment: { amountInCents: 4_200_000, paidAt: "2026-09-20T15:00:00.000Z" },
            },
          },
          ["registered", "confirmed", "onboarding_started", "onboarding_completed", "subscription"],
          "first_cycle_report",
        ),
      );
    });

    mode = "500";
    await page.goto(`${BASE_URL}/admin/users?user=u1`);
    await expect(page.getByTestId("user-panel-error")).toBeVisible();
    mode = "ok";
    await page.getByTestId("user-panel-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("summary-plan")).toContainText("Mensual");
    await expect(page.getByTestId("summary-subscription")).toContainText("Pago vencido");
    await expect(page.getByTestId("summary-last-payment")).toContainText("20 sep");
    await expect(page.getByTestId("summary-conversations")).toContainText("12");

    mode = "404";
    await page.goto(`${BASE_URL}/admin/users?user=ghost`);
    await expect(page.getByTestId("user-panel-not-found")).toHaveText("No encontramos a esta usuaria.");
  });

  test("viewport 375 — la tabla se desplaza dentro de su contenedor, ficha a todo el ancho, sin overflow", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedAuthToken(page);
    await page.route(isUsersList, (route) =>
      fulfillJson(route, page1([buildUser({ userId: "u1", email: "una-direccion-de-correo-extremadamente-larga@example.com", stage: "onboarding_in_progress", onboarding: { currentQuestionIndex: 7, totalQuestions: 18, startedAt: "2026-10-01T10:00:00.000Z", updatedAt: "2026-10-01T10:00:00.000Z" } })])),
    );
    await page.route(isUserDetail, (route) => fulfillJson(route, buildDetail({ userId: "u1" })));
    await page.goto(`${BASE_URL}/admin/users`);

    const row = page.getByTestId("user-row");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("7 de 18");
    const scroller = page.getByTestId("users-table-scroll");
    const { scrollWidth, clientWidth } = await scroller.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(scrollWidth).toBeGreaterThan(clientWidth);
    await expectNoHorizontalOverflow(page, 375);

    await row.getByRole("link").click();
    const panel = page.getByTestId("user-panel");
    await expect(panel).toBeVisible();
    const box = await panel.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(340);
    expect(box?.width).toBeLessThanOrEqual(375);
    await expect(page.getByTestId("user-panel-timeline")).toBeVisible();
    await expectNoHorizontalOverflow(page, 375);
  });

  test("panel — primer render muestra el skeleton, no un panel vacío", async ({ page }) => {
    await seedAuthToken(page);
    await page.route(isUsersList, (route) => fulfillJson(route, page1([buildUser({ userId: "u1" })])));
    await page.route(isUserDetail, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return fulfillJson(route, buildDetail({ userId: "u1" }));
    });
    await page.goto(`${BASE_URL}/admin/users?user=u1`);
    await expect(page.getByTestId("user-panel-loading")).toBeVisible();
    await expect(page.getByTestId("user-panel-not-found")).toHaveCount(0);
    await expect(page.getByTestId("user-panel-timeline")).toBeVisible();
  });

  test("viewport 768 — lista apilada con rail y ficha a todo el ancho del contenido", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await seedAuthToken(page);
    await page.route(isUsersList, (route) => fulfillJson(route, page1([buildUser({ userId: "u1" })])));
    await page.route(isUserDetail, (route) => fulfillJson(route, buildDetail({ userId: "u1" })));
    await page.goto(`${BASE_URL}/admin/users`);

    await expect(page.getByTestId("user-row")).toHaveCount(1);
    await expectNoHorizontalOverflow(page, 768);

    await page.getByTestId("user-row").getByRole("link").click();
    const box = await page.getByTestId("user-panel").boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(600);
    expect(box?.width).toBeLessThanOrEqual(768);
    await expectNoHorizontalOverflow(page, 768);
  });

  test("viewport 1440 — ordenar desde el select y ficha de dos columnas", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedAuthToken(page);
    const requests: URL[] = [];
    await page.route(isUsersList, (route) => {
      recordListPage(requests, new URL(route.request().url()));
      return fulfillJson(route, page1([buildUser({ userId: "u1" })]));
    });
    await page.route(isUserDetail, (route) => fulfillJson(route, buildDetail({ userId: "u1" })));
    await page.goto(`${BASE_URL}/admin/users`);

    await expect(page.getByTestId("users-table-header")).toBeVisible();
    await page.getByTestId("users-sort").click();
    await page.getByRole("option", { name: "Más conversaciones" }).click();
    await expect(page).toHaveURL(/sort=conversations/);
    await expect.poll(() => requests.at(-1)?.searchParams.get("sort")).toBe("conversations");
    expect(requests.at(-1)?.searchParams.get("order")).toBe("desc");

    await page.getByTestId("user-row").getByRole("link").click();
    const box = await page.getByTestId("user-panel").boundingBox();
    expect(box?.width).toBe(1112);
    await expect(page.getByTestId("user-usage")).toBeVisible();
    const usage = await page.getByTestId("user-usage").boundingBox();
    const contact = await page.getByTestId("user-contact").boundingBox();
    // Uso a la izquierda y Seguimiento a la derecha, lado a lado.
    expect((usage?.x ?? 0) + (usage?.width ?? 0)).toBeLessThanOrEqual(contact?.x ?? 0);
    await expectNoHorizontalOverflow(page, 1440);
  });
});

test.describe("Usuarias — breadcrumb de la vista por estado", () => {
  test("breadcrumb '← Usuarias / Sin confirmar', el link vuelve a la lista completa", async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    await page.route(isUsersList, (route) => fulfillJson(route, page1([buildUser()])));

    await page.goto(`${BASE_URL}/admin/users?stage=unconfirmed`);
    const nav = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(nav).toBeVisible();
    await expect(nav).toHaveText(/← Usuarias\s*\/\s*Sin confirmar/);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("Sin confirmar");

    await nav.getByRole("link", { name: "← Usuarias" }).click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.getByRole("heading", { level: 1, name: "Usuarias" })).toBeVisible();
  });

  test("vista por estado a 375px sin overflow horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedAuthToken(page);
    await page.route(isUsersList, (route) => fulfillJson(route, page1([buildUser()])));

    await page.goto(`${BASE_URL}/admin/users?stage=unconfirmed`);
    await expect(page.getByTestId("users-breadcrumb")).toBeVisible();
    await expectNoHorizontalOverflow(page, 375);
  });
});
