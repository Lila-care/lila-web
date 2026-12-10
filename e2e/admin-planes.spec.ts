import { test, expect, type Page } from "@playwright/test";
import {
  API_URL,
  BASE_URL,
  fulfillJson,
  seedSession,
} from "./support/learnMocks";

const PLANS_PATH = "/admin/plans";
const UNAVAILABLE = "No disponible aún";

// KAN-231 — Planes y pagos (Figma 1220:1698). Every call to ms-lila is mocked with exact
// matchers (path + method); anything not mocked answers 500 so a stray request fails loudly.
// Money: mutations are asserted with their exact method, path and body.

const isStats = (url: URL) => url.pathname === "/admin/dashboard/stats";
const isPlans = (url: URL) => url.pathname === "/admin/subscription/plans";
const isPlan = (url: URL) =>
  /^\/admin\/subscription\/plans\/[^/]+$/.test(url.pathname);
const isDiscounts = (url: URL) =>
  url.pathname === "/admin/subscription/discounts";
const isSubscribers = (url: URL) =>
  url.pathname === "/admin/subscription/subscribers";

interface PlanFixture {
  planId: string;
  name: string;
  amountInCents: number;
  currency: "COP";
  intervalDays: number | null;
  status: "active" | "inactive";
  description?: string;
  maxInteractionsPerDay: number | null;
}

function buildPlan(overrides: Partial<PlanFixture> = {}): PlanFixture {
  return {
    planId: "plan-1",
    name: "Premium",
    amountInCents: 2_990_000,
    currency: "COP",
    intervalDays: 30,
    status: "active",
    maxInteractionsPerDay: 20,
    ...overrides,
  };
}

function buildSubscriber(n: number, status = "active") {
  return {
    userId: `user-${n}`,
    email: `suscriptora${n}@example.com`,
    planName: "Premium",
    status,
    currentPeriodEnd: "2026-10-18T12:00:00.000Z",
    source: "paid",
  };
}

function buildStats(overrides: Record<string, unknown> = {}) {
  return {
    range: { days: 30, from: "2026-09-09", to: "2026-10-08" },
    newUsers: { total: 189, byDay: [] },
    activeUsers: { total: 143 },
    cycleReports: { total: 0, byDay: [] },
    conversations: { total: 0, byDay: [] },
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
        { planId: "plan-1", planName: "Premium", count: 46 },
        { planId: "plan-2", planName: "Invited", count: 18 },
      ],
      mrrInCents: 486_000_000,
    },
    profileTiers: { bienestar: 61, clinico: 23 },
    ...overrides,
  };
}

interface MockOptions {
  plans?: PlanFixture[];
  stats?: unknown;
  subscriberPages?: ReturnType<typeof buildSubscriber>[][];
  // Answers the next POST/PATCH of a plan with this status instead of saving it.
  failSaveWith?: number;
}

interface Mocked {
  mutations: { method: string; path: string; body: unknown }[];
  statsDays: (string | null)[];
  subscriberCursors: (string | null)[];
}

// A stateful mock: a create/update is visible to the refetch the hooks trigger right after.
async function mockApi(page: Page, options: MockOptions = {}): Promise<Mocked> {
  const plans = [...(options.plans ?? [buildPlan()])];
  const pages = options.subscriberPages ?? [[buildSubscriber(1)]];
  const seen: Mocked = { mutations: [], statsDays: [], subscriberCursors: [] };

  await page.route(`${API_URL}/**`, (route) =>
    fulfillJson(route, { message: "not mocked" }, 500),
  );
  await page.route(isStats, (route) => {
    seen.statsDays.push(new URL(route.request().url()).searchParams.get("days"));
    return fulfillJson(route, options.stats ?? buildStats());
  });
  await page.route(isDiscounts, (route) => fulfillJson(route, []));
  await page.route(isSubscribers, (route) => {
    const cursor = new URL(route.request().url()).searchParams.get("cursor");
    seen.subscriberCursors.push(cursor);
    const index = cursor ? Number(cursor.replace("page-", "")) + 1 : 0;
    return fulfillJson(route, {
      items: pages[index] ?? [],
      nextCursor: index < pages.length - 1 ? `page-${index}` : null,
    });
  });
  await page.route(isPlans, (route) => {
    const request = route.request();
    if (request.method() === "GET") return fulfillJson(route, plans);
    seen.mutations.push({
      method: request.method(),
      path: new URL(request.url()).pathname,
      body: request.postDataJSON(),
    });
    if (options.failSaveWith) {
      return fulfillJson(route, { message: "boom" }, options.failSaveWith);
    }
    const body = request.postDataJSON();
    const created = buildPlan({ planId: `plan-${plans.length + 1}`, ...body });
    plans.push(created);
    return fulfillJson(route, created, 201);
  });
  await page.route(isPlan, (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    seen.mutations.push({
      method: request.method(),
      path,
      body: request.postDataJSON(),
    });
    if (options.failSaveWith) {
      return fulfillJson(route, { message: "boom" }, options.failSaveWith);
    }
    const index = plans.findIndex((plan) => path.endsWith(`/${plan.planId}`));
    plans[index] = { ...plans[index], ...request.postDataJSON() };
    return fulfillJson(route, plans[index]);
  });
  return seen;
}

async function openPlans(page: Page, options: MockOptions = {}, roles = ["admin"]) {
  await seedSession(page, roles);
  const seen = await mockApi(page, options);
  await page.goto(`${BASE_URL}${PLANS_PATH}`);
  return seen;
}

async function noHorizontalOverflow(page: Page, width: number) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width);
}

test.describe("Planes y pagos — AC-1: vista principal con cifras reales", () => {
  test("encabezado, Ingresos, Suscriptoras por plan y De Free a pago con los datos del BE", async ({
    page,
  }) => {
    await openPlans(page);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Planes y pagos");
    const header = page.getByTestId("admin-page-header");
    await expect(header).toContainText("Ingresos, suscripciones y cobros pendientes");
    await expect(header.getByTestId("range-selector")).toBeVisible();

    const revenue = page.getByTestId("plans-overview-revenue");
    await expect(revenue.getByRole("heading", { level: 2, name: "Ingresos" })).toBeVisible();
    await expect(page.getByTestId("plans-kpi-mrr-value")).toContainText("4.860.000");
    await expect(page.getByTestId("plans-kpi-mrr")).toContainText("64 suscriptoras activas");
    await expect(page.getByTestId("plans-kpi-mrr-variation-missing")).toContainText(UNAVAILABLE);
    await expect(page.getByTestId("plans-kpi-past-due")).toContainText("Pagos vencidos");
    await expect(page.getByTestId("plans-kpi-past-due")).toContainText("9");

    const byPlan = page.getByTestId("plans-overview-byPlan");
    await expect(byPlan.getByRole("heading", { level: 3, name: "Suscriptoras por plan" })).toBeVisible();
    const premium = page.getByTestId("plans-by-plan-row-plan-1");
    await expect(premium).toContainText("Premium");
    await expect(premium).toContainText("46");
    await expect(premium).toContainText(/72\s%/);
    const invited = page.getByTestId("plans-by-plan-row-plan-2");
    await expect(invited).toContainText("Invited");
    await expect(invited).toContainText("18");
    await expect(invited).toContainText(/28\s%/);

    const funnel = page.getByTestId("plans-overview-funnel");
    await expect(funnel.getByRole("heading", { level: 3, name: "De Free a pago" })).toBeVisible();
    await expect(page.getByTestId("plans-funnel-row-registered")).toContainText("189");
    await expect(page.getByTestId("plans-funnel-row-registered")).toContainText(/100\s%/);
    await expect(page.getByTestId("plans-funnel-row-active-subscription")).toContainText("64");
    await expect(page.getByTestId("plans-funnel-row-active-subscription")).toContainText(/34\s%/);
  });

  test("lo que el BE no sirve dice «No disponible aún» y no inventa cifras", async ({ page }) => {
    await openPlans(page);
    await expect(page.getByTestId("plans-kpi-mrr")).toBeVisible();

    for (const id of ["plans-kpi-new-subscriptions", "plans-kpi-churn", "plans-kpi-early-adopter"]) {
      await expect(page.getByTestId(id)).toContainText(UNAVAILABLE);
    }
    await expect(page.getByTestId("plans-funnel-row-saw-plans")).toContainText(UNAVAILABLE);
    await expect(page.getByTestId("plans-funnel-row-started-payment")).toContainText(UNAVAILABLE);
    for (const id of ["plans-mrr-history", "plans-overdue-list"]) {
      await expect(page.getByTestId(`${id}-missing`)).toContainText(UNAVAILABLE);
    }
    await expect(page.getByTestId("plans-mrr-history")).toContainText("MRR por mes");
    await expect(page.getByTestId("plans-overdue-list")).toContainText("Pagos vencidos");
    // No deltas, no chart bars, no list rows.
    await expect(page.getByTestId("plans-overview")).not.toContainText("▲");
    await expect(page.getByTestId("plans-overview")).not.toContainText("▼");
    await expect(page.getByTestId("plans-overview").locator("[data-testid=plans-overdue-list] li")).toHaveCount(0);
  });

  test("las tarjetas sin lista que las respalde no son enlaces", async ({ page }) => {
    await openPlans(page);
    await expect(page.getByTestId("plans-kpi-past-due")).toBeVisible();
    for (const id of ["plans-kpi-past-due", "plans-kpi-early-adopter", "plans-kpi-mrr"]) {
      await expect(page.getByTestId(id)).not.toHaveAttribute("href", /.*/);
    }
    await expect(page.getByTestId("plans-overview").getByRole("link")).toHaveCount(0);
  });

  test("las pestañas Planes, Descuentos y Suscriptoras siguen accesibles bajo la vista principal", async ({
    page,
  }) => {
    await openPlans(page);
    const tabs = page.getByRole("tablist", { name: "Secciones de planes" });
    await expect(tabs.getByRole("tab")).toHaveText(["Planes", "Descuentos", "Suscriptoras"]);
    await expect(tabs.getByRole("tab", { name: "Planes" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("plan-row-plan-1")).toContainText("Premium");
    await expect(page.getByTestId("plans-page-subtitle")).toHaveText("1 plan · 1 activo");

    await page.getByTestId("tab-discounts").click();
    await expect(page.getByTestId("discounts-empty")).toBeVisible();
    await page.getByTestId("tab-subscribers").click();
    await expect(page.getByTestId("subscriber-row-user-1")).toContainText("suscriptora1@example.com");
  });

  test("el rango 7/30/90 pide stats con days exacto y mueve el embudo", async ({ page }) => {
    const seen = await openPlans(page);
    await expect(page.getByTestId("plans-overview-funnel")).toContainText("Registradas en los últimos 30 días");
    await page.unroute(isStats);
    await page.route(isStats, (route) => {
      seen.statsDays.push(new URL(route.request().url()).searchParams.get("days"));
      return fulfillJson(
        route,
        buildStats({
          range: { days: 7, from: "2026-10-02", to: "2026-10-08" },
          funnel: {
            registered: 40,
            confirmed: 38,
            onboardingStarted: 30,
            onboardingCompleted: 20,
            firstCycleReport: 10,
            firstConversation: 8,
            activeSubscription: 10,
          },
        }),
      );
    });

    await page.getByTestId("range-selector").click();
    await page.getByRole("option", { name: "7 días" }).click();
    await expect(page.getByTestId("plans-overview-funnel")).toContainText("Registradas en los últimos 7 días");
    await expect(page.getByTestId("plans-funnel-row-registered")).toContainText("40");
    await expect(page.getByTestId("plans-funnel-row-active-subscription")).toContainText(/25\s%/);
    expect(seen.statsDays[0]).toBe("30");
    expect(seen.statsDays.at(-1)).toBe("7");
  });

  test("sin suscripciones ni registradas: vacíos explícitos, sin porcentajes inventados", async ({ page }) => {
    await openPlans(page, {
      stats: buildStats({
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
      }),
    });
    await expect(page.getByTestId("plans-overview-revenue-empty")).toContainText("Todavía no hay suscripciones");
    await expect(page.getByTestId("plans-by-plan-empty")).toBeVisible();
    await expect(page.getByTestId("plans-funnel-empty")).toContainText("Nadie se registró en los últimos 30 días");
  });

  test("un plan con 0 suscripciones en la lista muestra guion y no un 0 % inventado", async ({ page }) => {
    await openPlans(page, {
      stats: buildStats({
        subscriptions: {
          totalSubscribers: 0,
          byStatus: { active: 0, past_due: 0, canceled: 0 },
          byPlan: [{ planId: "plan-1", planName: "Premium", count: 0 }],
          mrrInCents: 0,
        },
      }),
    });
    const row = page.getByTestId("plans-by-plan-row-plan-1");
    await expect(row).toContainText("Premium");
    await expect(row).toContainText("—");
    await expect(row).not.toContainText("%");
  });
});

test.describe("Planes y pagos — estados", () => {
  test("carga: cada bloque con stats muestra su esqueleto accesible y las pestañas ya se ven", async ({
    page,
  }) => {
    await seedSession(page, ["admin"]);
    await mockApi(page);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isStats, async (route) => {
      await gate;
      await fulfillJson(route, buildStats());
    });
    await page.goto(`${BASE_URL}${PLANS_PATH}`);

    for (const key of ["revenue", "byPlan", "funnel"]) {
      await expect(page.getByTestId(`plans-overview-${key}-loading`)).toBeVisible();
    }
    await expect(page.getByRole("status").filter({ hasText: "Cargando «Ingresos»…" })).toHaveCount(1);
    await expect(page.getByTestId("plan-row-plan-1")).toBeVisible();
    release();
    await expect(page.getByTestId("plans-kpi-mrr-value")).toBeVisible();
    await expect(page.getByTestId("plans-overview-revenue-loading")).toHaveCount(0);
  });

  test("error de stats: cada bloque con Reintentar, el catálogo sigue operable", async ({ page }) => {
    await seedSession(page, ["admin"]);
    await mockApi(page);
    let failing = true;
    await page.route(isStats, (route) =>
      failing
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, buildStats()),
    );
    await page.goto(`${BASE_URL}${PLANS_PATH}`);

    for (const key of ["revenue", "byPlan", "funnel"]) {
      await expect(page.getByTestId(`plans-overview-${key}-error`)).toContainText("No pudimos cargar");
    }
    await expect(page.getByTestId("plan-row-plan-1")).toBeVisible();
    await expect(page.getByTestId("plans-create-button")).toBeVisible();

    failing = false;
    await page.getByTestId("plans-overview-byPlan-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("plans-kpi-mrr-value")).toContainText("4.860.000");
    await expect(page.getByTestId("plans-overview-revenue-error")).toHaveCount(0);
  });

  test("planes sin crear: vacío con acción, y el resumen sigue mostrando los ingresos", async ({ page }) => {
    await openPlans(page, { plans: [] });
    await expect(page.getByTestId("plans-empty")).toContainText("Todavía no hay planes creados");
    await expect(page.getByTestId("plans-empty-create")).toBeVisible();
    await expect(page.getByTestId("plans-page-subtitle")).toHaveText("0 planes");
    await expect(page.getByTestId("plans-kpi-mrr-value")).toBeVisible();
  });

  test("jerarquía h1 → h2 → h3 sin saltos", async ({ page }) => {
    await openPlans(page);
    await expect(page.getByTestId("plans-overview-funnel")).toBeVisible();
    const levels = await page
      .getByTestId("plans-page")
      .locator("h1, h2, h3, h4")
      .evaluateAll((els) => els.map((el) => Number(el.tagName.slice(1))));
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("Planes y pagos — AC-2: crear y editar un plan", () => {
  test("crear plan: POST exacto, aparece en la lista y en el contador", async ({ page }) => {
    const seen = await openPlans(page, { plans: [] });
    await page.getByTestId("plans-create-button").click();
    await expect(page.getByRole("dialog", { name: "Nuevo plan" })).toBeVisible();
    await page.getByTestId("plan-name-input").fill("Plan Básico");
    await page.getByTestId("plan-amount-input").fill("19900");
    await page.getByTestId("plan-interval-days-input").fill("30");
    await page.getByTestId("plan-max-interactions-input").fill("5");
    await page.getByTestId("plan-description-input").fill("Para empezar");
    await page.getByTestId("plan-save-button").click();

    await expect(page.getByTestId("plan-panel")).toHaveCount(0);
    expect(seen.mutations).toEqual([
      {
        method: "POST",
        path: "/admin/subscription/plans",
        body: {
          name: "Plan Básico",
          amountInCents: 1_990_000,
          intervalDays: 30,
          maxInteractionsPerDay: 5,
          description: "Para empezar",
          currency: "COP",
        },
      },
    ]);
    await expect(page.getByTestId("plan-row-plan-1")).toContainText("Plan Básico");
    await expect(page.getByTestId("plans-page-subtitle")).toHaveText("1 plan · 1 activo");
  });

  test("editar plan: PATCH exacto con el nombre nuevo y el resto igual", async ({ page }) => {
    const seen = await openPlans(page);
    await page.getByTestId("plan-edit-plan-1").click();
    await expect(page.getByRole("dialog", { name: "Editar plan" })).toBeVisible();
    await page.getByTestId("plan-name-input").fill("Premium Plus");
    await page.getByTestId("plan-save-button").click();

    await expect(page.getByTestId("plan-panel")).toHaveCount(0);
    expect(seen.mutations).toEqual([
      {
        method: "PATCH",
        path: "/admin/subscription/plans/plan-1",
        body: {
          name: "Premium Plus",
          amountInCents: 2_990_000,
          intervalDays: 30,
          maxInteractionsPerDay: 20,
          description: "",
          status: "active",
        },
      },
    ]);
    await expect(page.getByTestId("plan-row-plan-1")).toContainText("Premium Plus");
  });

  test("desactivar pide confirmación y activar de nuevo viaja como status exacto", async ({ page }) => {
    const seen = await openPlans(page);
    await page.getByTestId("plan-edit-plan-1").click();
    await page.getByTestId("plan-status-toggle").click();
    await page.getByTestId("plan-save-button").click();
    await expect(page.getByTestId("plan-save-button")).toHaveText("¿Confirmar desactivación?");
    expect(seen.mutations).toHaveLength(0);
    await page.getByTestId("plan-save-button").click();
    await expect(page.getByTestId("plan-panel")).toHaveCount(0);
    expect(seen.mutations).toHaveLength(1);
    expect(seen.mutations[0]).toMatchObject({
      method: "PATCH",
      path: "/admin/subscription/plans/plan-1",
      body: { status: "inactive" },
    });
    await expect(page.getByTestId("plan-row-plan-1")).toContainText("Inactivo");
    await expect(page.getByTestId("plans-page-subtitle")).toHaveText("1 plan · 0 activos");

    await page.getByTestId("plan-edit-plan-1").click();
    await page.getByTestId("plan-status-toggle").click();
    await page.getByTestId("plan-save-button").click();
    await expect(page.getByTestId("plan-panel")).toHaveCount(0);
    expect(seen.mutations).toHaveLength(2);
    expect(seen.mutations[1]).toMatchObject({
      method: "PATCH",
      path: "/admin/subscription/plans/plan-1",
      body: { status: "active" },
    });
    await expect(page.getByTestId("plan-row-plan-1")).toContainText("Activo");
  });

  test("si guardar falla, el panel queda abierto con el error visible", async ({ page }) => {
    const seen = await openPlans(page, { failSaveWith: 500 });
    await page.getByTestId("plan-edit-plan-1").click();
    await page.getByTestId("plan-name-input").fill("Premium Plus");
    await page.getByTestId("plan-save-button").click();

    await expect(page.getByTestId("plan-save-error")).toHaveText(
      "No pudimos guardar el plan. Intentá de nuevo.",
    );
    await expect(page.getByTestId("plan-panel")).toBeVisible();
    expect(seen.mutations).toHaveLength(1);
    await expect(page.getByTestId("plan-row-plan-1")).toContainText("Premium");
    await expect(page.getByTestId("plan-row-plan-1")).not.toContainText("Premium Plus");
  });

  test("ledger de suscriptoras: estados, solo lectura y Cargar más con el cursor exacto", async ({ page }) => {
    const seen = await openPlans(page, {
      subscriberPages: [
        [buildSubscriber(1), buildSubscriber(2, "past_due")],
        [buildSubscriber(3, "canceled")],
      ],
    });
    await page.getByTestId("tab-subscribers").click();
    await expect(page.getByTestId("subscriber-row-user-2")).toContainText("Pago vencido");
    await expect(page.getByTestId("subscriber-row-user-1")).toContainText("Activa");
    await expect(page.getByTestId("plans-page-subtitle")).toHaveText("2+ suscriptoras");
    await expect(page.getByTestId("plans-create-button")).toHaveCount(0);

    await page.getByTestId("subscribers-load-more").click();
    await expect(page.getByTestId("subscriber-row-user-3")).toContainText("Cancelada");
    await expect(page.getByTestId("subscribers-load-more")).toHaveCount(0);
    expect(seen.subscriberCursors).toEqual([null, "page-0"]);
    expect(seen.mutations).toHaveLength(0);
  });
});

test.describe("Planes y pagos — menú y acceso por rol", () => {
  test("el ítem «Planes y pagos» queda activo", async ({ page }) => {
    await openPlans(page);
    await expect(page.getByTestId("nav-item-plans")).toHaveAttribute("aria-current", "page");
  });

  test("una revisora médica sin rol admin va a Contenido", async ({ page }) => {
    await seedSession(page, ["medical_reviewer"]);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
    await page.goto(`${BASE_URL}${PLANS_PATH}`);
    await expect(page).toHaveURL(/\/admin\/content/);
    await expect(page.getByTestId("plans-page")).toHaveCount(0);
  });

  test("sin sesión vuelve al login", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}${PLANS_PATH}`);
    await expect(page).toHaveURL(/\/admin$/);
  });
});

for (const width of [768, 375]) {
  test.describe(`Planes y pagos — ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("apila los bloques sin desborde horizontal", async ({ page }) => {
      await openPlans(page);
      await expect(page.getByTestId("plans-overview-funnel")).toBeVisible();
      const mrr = await page.getByTestId("plans-mrr-history").boundingBox();
      const byPlan = await page.getByTestId("plans-overview-byPlan").boundingBox();
      const funnel = await page.getByTestId("plans-overview-funnel").boundingBox();
      const overdue = await page.getByTestId("plans-overdue-list").boundingBox();
      expect(mrr && byPlan && funnel && overdue).toBeTruthy();
      expect(byPlan!.y).toBeGreaterThanOrEqual(mrr!.y + mrr!.height - 1);
      expect(overdue!.y).toBeGreaterThanOrEqual(funnel!.y + funnel!.height - 1);
      await noHorizontalOverflow(page, width);

      await page.getByTestId("tab-subscribers").click();
      await expect(page.getByTestId("subscriber-row-user-1")).toBeVisible();
      await noHorizontalOverflow(page, width);
    });

    test("el panel de edición también cabe sin desborde", async ({ page }) => {
      await openPlans(page);
      await expect(page.getByTestId("plan-row-plan-1")).toBeVisible();
      await page.getByTestId("plan-row-plan-1-open").or(page.getByTestId("plan-edit-plan-1")).first().click();
      await expect(page.getByTestId("plan-panel")).toBeVisible();
      await noHorizontalOverflow(page, width);
    });
  });
}
