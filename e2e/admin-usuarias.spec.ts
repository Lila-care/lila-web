import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";

// KAN-223 — Usuarias (Figma 1215:177 + 1217:404 / 1228:1955 / 1228:2417 / 1228:2879 / 1228:3341).
// Every API call is mocked with exact-path matchers (the glob /admin/dashboard/users* would
// also swallow /recent, /attention and /:userId).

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
  await page.evaluate((t) => localStorage.setItem("lila_id_token", t), fakeIdToken());
}

const isUsersList = (url: URL) => url.pathname === "/admin/dashboard/users";
const isStats = (url: URL) => url.pathname === "/admin/dashboard/stats";
const isUserDetail = (url: URL) =>
  /^\/admin\/dashboard\/users\/(?!recent$|attention$)[^/]+$/.test(url.pathname);

const RANGE = { days: 30, from: "2026-09-09", to: "2026-10-08" };

function buildStats(overrides: Record<string, unknown> = {}) {
  return {
    range: RANGE,
    newUsers: { total: 189, byDay: [] },
    activeUsers: { total: 143 },
    cycleReports: { total: 18, byDay: [] },
    conversations: { total: 30, byDay: [] },
    retention: { newUsersInRange: 189, returned: 80, rate: 80 / 189, unconfirmedCount: 3 },
    funnel: {
      registered: 189,
      confirmed: 181,
      onboardingStarted: 170,
      onboardingCompleted: 142,
      firstCycleReport: 118,
      firstConversation: 97,
      activeSubscription: 20,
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
    userId: "u1",
    email: "marta.silva@example.com",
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

function page1(data: unknown[], total = data.length, totalPages = 1) {
  return { data, total, page: 1, limit: 20, totalPages };
}

const DAY_MS = 24 * 60 * 60 * 1000;
const spanDays = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

// Totals the mocked BE answers to the one-row (limit=1) count requests.
const COUNTS = {
  total: 1166,
  active: 512,
  at_risk: 236,
  inactive: 301,
  onboarding: 71,
  unconfirmed: 46,
  paid: 52,
};

function countFor(url: URL): number {
  const p = url.searchParams;
  if (p.get("stage") === "subscribed") return COUNTS.paid;
  if (p.get("stage") === "unconfirmed") return COUNTS.unconfirmed;
  if (p.get("stage") === "onboarding_in_progress") return COUNTS.onboarding;
  if (p.get("activeInRange") === "true") {
    const from = p.get("from");
    const to = p.get("to");
    if (!from) return COUNTS.inactive;
    return spanDays(from, to ?? from) === 6 ? COUNTS.active : COUNTS.at_risk;
  }
  return COUNTS.total;
}

interface Mocks {
  // Rows of the list (limit=20) requests.
  rows?: unknown[];
  listTotal?: number;
  failCounts?: boolean;
  stats?: Record<string, unknown>;
  listRequests?: URL[];
}

async function mockUsuarias(page: Page, mocks: Mocks = {}) {
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
  await page.route(isStats, (route) => fulfillJson(route, buildStats(mocks.stats)));
  await page.route(isUsersList, (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get("limit") === "1") {
      if (mocks.failCounts) return fulfillJson(route, { message: "boom" }, 500);
      return fulfillJson(route, { ...page1([], countFor(url)), limit: 1 });
    }
    mocks.listRequests?.push(url);
    const rows = mocks.rows ?? [buildUser()];
    return fulfillJson(route, page1(rows, mocks.listTotal ?? rows.length));
  });
  await page.route(isUserDetail, (route) =>
    fulfillJson(route, {
      ...buildUser(),
      tiers: [],
      timeline: [],
      stoppedAt: null,
      summary: { conversations: 0, cycleReports: 0, plan: null, subscriptionStatus: "none", lastPayment: null },
    }),
  );
}

async function openUsuarias(page: Page, mocks: Mocks = {}, search = "") {
  await seedAuthToken(page);
  await mockUsuarias(page, mocks);
  await page.goto(`${BASE_URL}/admin/users${search}`);
  await expect(page.getByTestId("users-page")).toBeVisible();
}

async function expectNoHorizontalOverflow(page: Page, width: number) {
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(width);
}

const STATES = [
  { key: "active", label: "Activas", search: "?activity=active", count: "512", title: "Usuarias activas" },
  { key: "at_risk", label: "En riesgo", search: "?activity=at_risk", count: "236", title: "Usuarias en riesgo" },
  { key: "inactive", label: "Inactivas", search: "?activity=inactive", count: "301", title: "Usuarias inactivas" },
  { key: "onboarding", label: "En onboarding", search: "?stage=onboarding_in_progress", count: "71", title: "Usuarias en onboarding" },
  { key: "unconfirmed", label: "Sin confirmar", search: "?stage=unconfirmed", count: "46", title: "Usuarias sin confirmar" },
] as const;

test.describe("Usuarias — pantalla completa (Figma 02)", () => {
  test("encabezado, estados con conteos reales, embudo, adherencia, cohorte y lista", async ({ page }) => {
    await openUsuarias(page);

    await expect(page.getByRole("heading", { level: 1, name: "Usuarias" })).toBeVisible();
    await expect(page.getByTestId("admin-page-header")).toContainText(
      "1.166 registradas · ¿quién se está quedando y quién se está yendo?",
    );
    await expect(page.getByTestId("admin-page-header").getByTestId("range-selector")).toBeVisible();

    await expect(page.getByRole("heading", { name: "Estado de las usuarias" })).toBeVisible();
    await expect(page.getByTestId("users-states")).toContainText("los porcentajes son sobre 1.166");
    const active = page.getByTestId("users-state-active");
    await expect(active).toContainText("512");
    await expect(active).toContainText("44 % del total · <7 días");
    await expect(active).toContainText("Ver 512 usuarias →");
    await expect(page.getByTestId("users-state-unconfirmed")).toContainText("4 % del total · sin confirmar");

    await expect(page.getByTestId("users-funnel")).toContainText("Embudo de activación");
    await expect(page.locator('[data-testid^="users-funnel-"][data-testid$="Completed"]')).toHaveCount(1);
    await expect(page.getByTestId("users-funnel-confirmed")).toContainText("96 %");
    await expect(page.getByTestId("users-funnel-confirmed")).toContainText("−8 sin confirmar");
    // Pasos sin filtro equivalente: fila sin enlace.
    await expect(page.getByTestId("users-funnel-confirmed").getByRole("link")).toHaveCount(0);
    await expect(page.getByTestId("users-funnel-onboardingCompleted").getByRole("link")).toHaveCount(1);

    await expect(page.getByTestId("users-adherence")).toContainText("Registra ciclo o síntomas");
    await expect(page.getByTestId("users-adherence").getByTestId("missing-value")).toHaveCount(4);

    await expect(page.getByTestId("users-cohort-empty")).toContainText("No disponible aún");
    await expect(page.getByTestId("users-cohort-aggregate")).toContainText("80 de 189 nuevas usuarias volvieron (42 %)");

    await expect(page.getByRole("heading", { name: "Todas las usuarias" })).toBeVisible();
    await expect(page.getByTestId("users-chip-all")).toHaveText("Todas · 1.166");
    await expect(page.getByTestId("users-chip-all")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("users-chip-at_risk")).toHaveText("En riesgo · 236");
    await expect(page.getByTestId("users-search")).toBeVisible();
    await expect(page.getByTestId("users-table-header")).toContainText("Última actividad");
    await expect(page.getByTestId("users-count")).toHaveText("Mostrando 1–1 de 1");
    await expect(page.getByTestId("users-prev-page")).toBeDisabled();
    await expect(page.getByTestId("users-export")).toHaveCount(0);
  });

  test("fila — estado desde los datos y onboarding real; adherencia y contacto sin dato", async ({ page }) => {
    const day = (n: number) => new Date(Date.now() - n * DAY_MS).toISOString();
    await openUsuarias(page, {
      rows: [
        buildUser({ userId: "a", subscriptionStatus: "past_due", lastActivityAt: day(5) }),
        buildUser({
          userId: "b",
          stage: "onboarding_in_progress",
          onboarding: { currentQuestionIndex: 7, totalQuestions: 18, startedAt: day(3), updatedAt: day(3) },
          lastActivityAt: day(3),
        }),
        buildUser({ userId: "c", lastActivityAt: day(9) }),
        buildUser({ userId: "d", lastActivityAt: day(40) }),
        buildUser({ userId: "e", stage: "unconfirmed", accountStatus: "unconfirmed", lastActivityAt: null }),
        buildUser({ userId: "f", lastActivityAt: day(2) }),
      ],
    });

    const rows = page.getByTestId("user-row");
    await expect(rows).toHaveCount(6);
    await expect(rows.nth(0).getByTestId("status-badge-past_due")).toBeVisible();
    await expect(rows.nth(0)).toContainText("hace 5 días");
    await expect(rows.nth(1).getByTestId("status-badge-onboarding")).toBeVisible();
    await expect(rows.nth(1)).toContainText("7 de 18");
    await expect(rows.nth(2).getByTestId("status-badge-at_risk")).toBeVisible();
    await expect(rows.nth(3).getByTestId("status-badge-inactive")).toBeVisible();
    await expect(rows.nth(3)).toContainText("hace 40 días");
    await expect(rows.nth(4).getByTestId("status-badge-unconfirmed")).toBeVisible();
    await expect(rows.nth(5).getByTestId("status-badge-active")).toBeVisible();
    // Adherencia, contacto y (sin actividad) última actividad: guion, nunca un dato inventado.
    await expect(rows.nth(0).getByTestId("missing-value")).toHaveCount(2);
    await expect(rows.nth(4).getByTestId("missing-value")).toHaveCount(3);
    await expect(rows.nth(0)).not.toContainText("Sin contacto");
  });

  test("conteo que falla — la tarjeta dice «No disponible aún» y no es un enlace", async ({ page }) => {
    await openUsuarias(page, { failCounts: true });

    const card = page.getByTestId("users-state-active");
    await expect(card).toContainText("No disponible aún");
    await expect(page.locator('a[data-testid="users-state-active"]')).toHaveCount(0);
    await expect(page.getByTestId("users-chip-active")).toHaveText("Activas");
    await expect(page.getByTestId("admin-page-header")).not.toContainText("registradas");
  });

  test("embudo con paso previo en cero — guion, no «0 %»", async ({ page }) => {
    await openUsuarias(page, {
      stats: {
        funnel: {
          registered: 10,
          confirmed: 0,
          onboardingStarted: 0,
          onboardingCompleted: 0,
          firstCycleReport: 0,
          firstConversation: 0,
          activeSubscription: 0,
        },
      },
    });
    await expect(page.getByTestId("users-funnel-confirmed")).toContainText("0 %");
    await expect(page.getByTestId("users-funnel-onboardingStarted")).not.toContainText("0 %");
    await expect(page.getByTestId("users-funnel-onboardingStarted")).toContainText("—");
  });

  test("estados de la lista — error con reintento, vacío y sin resultados", async ({ page }) => {
    await seedAuthToken(page);
    let mode: "error" | "empty" = "error";
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isUsersList, (route) => {
      const url = new URL(route.request().url());
      if (url.searchParams.get("limit") === "1") return fulfillJson(route, { ...page1([], 0), limit: 1 });
      return mode === "error" ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, page1([]));
    });
    await page.goto(`${BASE_URL}/admin/users`);
    await expect(page.getByTestId("users-error")).toBeVisible();
    mode = "empty";
    await page.getByTestId("users-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("users-empty")).toContainText("Todavía no hay usuarias");

    await page.goto(`${BASE_URL}/admin/users?stage=unconfirmed`);
    await expect(page.getByTestId("users-no-results")).toContainText("Sin resultados");
  });

  test("conserva rango, orden y etapa: el rango de registro, el orden y la etapa siguen disponibles", async ({ page }) => {
    const listRequests: URL[] = [];
    await openUsuarias(page, { listRequests });
    await page.getByTestId("users-range-filter").click();
    await page.getByRole("option", { name: "Últimos 7 días" }).click();
    await expect(page).toHaveURL(/from=.*&to=/);
    await expect.poll(() => listRequests.at(-1)?.searchParams.get("from")).toBeTruthy();

    await page.getByTestId("users-sort").click();
    await page.getByRole("option", { name: "Correo: A → Z" }).click();
    await expect(page).toHaveURL(/sort=email/);

    await page.getByTestId("users-stage-filter").click();
    await page.getByRole("option", { name: "Con plan" }).click();
    await expect.poll(() => listRequests.at(-1)?.searchParams.get("stage")).toBe("subscribed");
    // Etapa sin chip: la lista queda en la vista completa, con «Limpiar».
    await expect(page.getByRole("heading", { level: 1, name: "Usuarias" })).toBeVisible();
    await page.getByTestId("users-clear-filters").click();
    await expect(page).toHaveURL(/\/admin\/users\?sort=email&order=asc$/);
  });

  test("plantilla del agente — se abre bajo demanda y no se pide antes", async ({ page }) => {
    let templateRequests = 0;
    await seedAuthToken(page);
    await mockUsuarias(page);
    await page.route(`${API_URL}/lila/template*`, (route) => {
      templateRequests += 1;
      return fulfillJson(route, { name: "T", systemPrompt: "p", defaultModel: "m", freeQuestionLimit: 3, isActive: true });
    });
    await page.goto(`${BASE_URL}/admin/users`);
    await expect(page.getByTestId("users-template-toggle")).toHaveAttribute("aria-expanded", "false");
    expect(templateRequests).toBe(0);
    await page.getByTestId("users-template-toggle").click();
    await expect(page.getByTestId("users-template-toggle")).toHaveAttribute("aria-expanded", "true");
  });
});

test.describe("Usuarias — AC-1 elegir un estado filtra por URL (Figma 03*)", () => {
  for (const state of STATES) {
    test(`tarjeta «${state.label}» → ${state.search}: título, breadcrumb, chip, resumen y pedido`, async ({ page }) => {
      const listRequests: URL[] = [];
      await openUsuarias(page, { listRequests });

      await page.getByTestId(`users-state-${state.key}`).click();

      await expect(page).toHaveURL(new RegExp(`/admin/users\\${state.search}$`));
      await expect(page.getByRole("heading", { level: 1, name: state.label })).toBeVisible();
      const crumb = page.getByRole("navigation", { name: "Breadcrumb" });
      await expect(crumb).toContainText("← Usuarias");
      await expect(crumb.locator('[aria-current="page"]')).toHaveText(state.label);
      await expect(page.getByTestId("admin-page-header")).toContainText(`${state.count} usuarias`);
      await expect(page.getByTestId("users-states")).toContainText(`Filtro activo: ${state.label}`);

      // La tarjeta activa se resalta y las otras se atenúan.
      const selected = page.getByTestId(`users-state-${state.key}`);
      await expect(selected).toHaveAttribute("aria-current", "true");
      await expect(selected).toContainText("Viendo esta lista ✓");
      const other = STATES.find((s) => s.key !== state.key)!;
      await expect(page.getByTestId(`users-state-${other.key}`)).not.toHaveAttribute("aria-current", "true");
      await expect(page.getByTestId(`users-state-${other.key}`)).toHaveCSS("opacity", "0.6");

      await expect(page.getByTestId("users-chip-" + state.key)).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByTestId("users-chip-all")).toHaveAttribute("aria-pressed", "false");
      await expect(page.getByTestId("users-segment-summary")).toHaveAttribute("data-state", state.key);
      await expect(page.getByTestId("users-segment-kpi-1")).toBeVisible();
      await expect(page.getByRole("heading", { name: state.title })).toBeVisible();
      await expect(page.getByTestId("user-row")).toHaveCount(1);
      await expect(page.getByTestId("users-export")).toBeDisabled();

      const request = listRequests.at(-1);
      if (state.key === "onboarding") expect(request?.searchParams.get("stage")).toBe("onboarding_in_progress");
      else if (state.key === "unconfirmed") expect(request?.searchParams.get("stage")).toBe("unconfirmed");
      else {
        expect(request?.searchParams.get("activeInRange")).toBe("true");
        expect(request?.searchParams.get("to")).toBeTruthy();
        expect(request?.searchParams.get("sort")).toBe("lastActivityAt");
        expect(request?.searchParams.get("order")).toBe(state.key === "active" ? "desc" : "asc");
      }
    });
  }

  test("ventanas de actividad — Activas = 7 días, En riesgo = 7 a 30, Inactivas = más de 30", async ({ page }) => {
    const listRequests: URL[] = [];
    await openUsuarias(page, { listRequests }, "?activity=active");
    await expect(page.getByTestId("user-row")).toHaveCount(1);
    const active = listRequests.at(-1)!.searchParams;
    expect(spanDays(active.get("from")!, active.get("to")!)).toBe(6);

    await page.getByTestId("users-chip-at_risk").click();
    await expect.poll(() => listRequests.at(-1)?.searchParams.get("from")).not.toBe(active.get("from"));
    const risk = listRequests.at(-1)!.searchParams;
    expect(spanDays(risk.get("from")!, risk.get("to")!)).toBe(23);
    expect(spanDays(risk.get("to")!, active.get("to")!)).toBe(7);

    await page.getByTestId("users-chip-inactive").click();
    await expect.poll(() => listRequests.at(-1)?.searchParams.get("from")).toBeNull();
    const inactive = listRequests.at(-1)!.searchParams;
    expect(spanDays(inactive.get("to")!, active.get("to")!)).toBe(31);
    // La ventana de actividad usa el único par from/to del BE: no hay rango de registro.
    await expect(page.getByTestId("users-range-filter")).toHaveCount(0);
  });

  test("chip: elegir cambia de vista; la × y «Todas» limpian el filtro y conservan la búsqueda", async ({ page }) => {
    await openUsuarias(page);

    await page.getByTestId("users-chip-onboarding").click();
    await expect(page).toHaveURL(/stage=onboarding_in_progress/);
    await expect(page.getByRole("heading", { level: 1, name: "En onboarding" })).toBeVisible();
    await expect(page.getByTestId("users-chip-onboarding").locator("svg")).toBeVisible();

    await page.getByTestId("users-search").fill("ana");
    await expect(page).toHaveURL(/search=ana/);

    await page.getByTestId("users-chip-onboarding").click();
    await expect(page).toHaveURL(/\/admin\/users\?search=ana$/);
    await expect(page.getByRole("heading", { level: 1, name: "Usuarias" })).toBeVisible();
    await expect(page.getByTestId("users-segment-summary")).toHaveCount(0);

    await page.getByTestId("users-chip-unconfirmed").click();
    await expect(page).toHaveURL(/stage=unconfirmed/);
    await page.getByTestId("users-chip-all").click();
    await expect(page).toHaveURL(/\/admin\/users\?search=ana$/);
    await expect(page.getByTestId("users-chip-all")).toHaveAttribute("aria-pressed", "true");
  });

  test("resumen del segmento — «En plan pago» es un conteo real; el resto, «No disponible aún»", async ({ page }) => {
    await openUsuarias(page, {}, "?activity=active");
    const planKpi = page.getByTestId("users-segment-kpi-3");
    await expect(planKpi).toContainText("En plan pago");
    await expect(planKpi).toContainText("52");
    await expect(planKpi).toContainText("10 % del segmento");
    await expect(page.getByTestId("users-segment-kpi-1")).toContainText("No disponible aún");
    await expect(page.getByTestId("users-segment-summary").getByTestId("missing-value")).toHaveCount(3);

    // El resto de las vistas no tiene ningún dato propio para el bloque.
    await page.getByTestId("users-chip-at_risk").click();
    await expect(page.getByTestId("users-segment-summary").getByTestId("missing-value")).toHaveCount(4);
  });

  test("las cinco vistas abren con su título y breadcrumb al entrar por URL", async ({ page }) => {
    await seedAuthToken(page);
    await mockUsuarias(page);
    for (const state of STATES) {
      await page.goto(`${BASE_URL}/admin/users${state.search}`);
      await expect(page.getByRole("heading", { level: 1, name: state.label })).toBeVisible();
      await expect(page.getByTestId("users-breadcrumb")).toContainText("← Usuarias");
      await expect(page.getByTestId("users-breadcrumb").locator('[aria-current="page"]')).toHaveText(state.label);
      await expect(page.getByTestId(`users-chip-${state.key}`)).toHaveAttribute("aria-pressed", "true");
    }
  });
});

test.describe("Usuarias — AC-3 cada fila es un solo enlace a la ficha", () => {
  test("clic y Enter abren la ficha con ?user=; sin tr ni onClick en la fila", async ({ page }) => {
    await openUsuarias(page, { rows: [buildUser({ userId: "u1" }), buildUser({ userId: "u2", email: "ana@example.com" })] });

    const rows = page.getByTestId("user-row");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0).locator("a")).toHaveCount(1);
    await expect(rows.nth(0).locator("button")).toHaveCount(0);
    await expect(page.locator("#root tr")).toHaveCount(0);

    await rows.nth(0).getByRole("link").click();
    await expect(page).toHaveURL(/\/admin\/users\?user=u1$/);
    await expect(page.getByTestId("user-panel")).toBeVisible();
    await page.getByTestId("user-panel-close").click();
    await expect(page).toHaveURL(/\/admin\/users$/);

    const second = rows.nth(1).getByRole("link");
    await second.focus();
    await expect(second).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\?user=u2$/);
    await expect(page.getByTestId("user-panel")).toBeVisible();
  });

  test("el color va en spans internos: el hover de la fila no cambia el color del texto", async ({ page }) => {
    await openUsuarias(page);
    const link = page.getByTestId("user-row").getByRole("link");
    const label = link.getByText("marta.silva@example.com");
    const before = await label.evaluate((el) => getComputedStyle(el).color);
    await link.hover();
    expect(await label.evaluate((el) => getComputedStyle(el).color)).toBe(before);
  });

  test("la ficha se abre también desde una vista por estado y conserva el filtro", async ({ page }) => {
    await openUsuarias(page, {}, "?stage=unconfirmed");
    await page.getByTestId("user-row").getByRole("link").click();
    await expect(page).toHaveURL(/stage=unconfirmed&user=u1|user=u1&stage=unconfirmed/);
    await expect(page.getByTestId("user-panel")).toBeVisible();
  });
});

test.describe("Usuarias — responsive", () => {
  for (const width of [768, 375]) {
    test(`${width}px — bloques apilados, tabla con scroll interno y sin desborde (completa y por estado)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openUsuarias(page, {
        rows: [buildUser({ email: "una-direccion-de-correo-extremadamente-larga-para-probar@example.com" })],
      });
      await expect(page.getByTestId("user-row")).toHaveCount(1);
      await expectNoHorizontalOverflow(page, width);
      const scroller = page.getByTestId("users-table-scroll");
      const dims = await scroller.evaluate((el) => ({ s: el.scrollWidth, c: el.clientWidth }));
      expect(dims.s).toBeGreaterThan(dims.c);

      await page.getByTestId("users-chip-at_risk").click();
      await expect(page.getByTestId("users-segment-summary")).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
    });
  }
});

test.describe("Usuarias — AC-4 retención por cohorte: datos disponibles o vacío explícito", () => {
  test("con `retention` en el mock: agregado real y la matriz semanal dice «No disponible aún»", async ({ page }) => {
    await openUsuarias(page);

    const card = page.getByTestId("users-cohort");
    await expect(card.getByRole("heading", { name: "Retención por cohorte" })).toBeVisible();
    await expect(page.getByTestId("users-cohort-aggregate")).toContainText(
      "En los últimos 30 días: 80 de 189 nuevas usuarias volvieron (42 %).",
    );
    // La API no trae la matriz semana a semana: vacío explícito, sin celdas inventadas.
    await expect(page.getByTestId("users-cohort-empty")).toContainText("No disponible aún");
    await expect(page.getByTestId("users-cohort-empty")).toContainText("retención semana a semana");
    await expect(card.locator('[data-testid^="cohort-cell"]')).toHaveCount(0);
  });

  test("sin registros nuevos en el rango: guion, no «0 %», y el vacío explícito sigue", async ({ page }) => {
    await openUsuarias(page, {
      stats: { retention: { newUsersInRange: 0, returned: 0, rate: 0, unconfirmedCount: 0 } },
    });

    await expect(page.getByTestId("users-cohort-aggregate")).toContainText("no hubo registros nuevos");
    await expect(page.getByTestId("users-cohort-aggregate")).toContainText("(—)");
    await expect(page.getByTestId("users-cohort")).not.toContainText("0 %");
    await expect(page.getByTestId("users-cohort-empty")).toContainText("No disponible aún");
  });

  test("si el pedido de estadísticas falla: error con reintento y la tarjeta no inventa datos", async ({ page }) => {
    await seedAuthToken(page);
    await mockUsuarias(page);
    let fail = true;
    await page.route(isStats, (route) =>
      fail ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, buildStats()),
    );
    await page.goto(`${BASE_URL}/admin/users`);

    await expect(page.getByTestId("users-stats-error")).toBeVisible();
    await expect(page.getByTestId("users-cohort")).toHaveCount(0);
    fail = false;
    await page.getByTestId("users-stats-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("users-cohort-empty")).toBeVisible();
  });
});
