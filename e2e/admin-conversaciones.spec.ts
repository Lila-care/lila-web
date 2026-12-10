import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";
const CONVERSATIONS_PATH = "/admin/conversations";

// KAN-227 — Conversaciones (Figma 1219:1064). Every API call is mocked with exact matchers.

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(body),
  });
}

function fakeIdToken(groups: string[]): string {
  const encode = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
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
  await page.evaluate(
    (t) => localStorage.setItem("lila_id_token", t),
    fakeIdToken(groups),
  );
}

const isStats = (url: URL) => url.pathname === "/admin/dashboard/stats";

function day(date: string, count: number) {
  return { date, count };
}

// Four Monday-to-Sunday weeks: 5 oct (10+5), 12 oct (20), 19 oct (8+4), 26 oct (30).
const CONVERSATIONS_BY_DAY = [
  day("2026-10-06", 10),
  day("2026-10-07", 5),
  day("2026-10-14", 20),
  day("2026-10-21", 8),
  day("2026-10-23", 4),
  day("2026-10-28", 30),
];

function buildStats(overrides: Record<string, unknown> = {}, days = 30) {
  return {
    range: { days, from: "2026-09-29", to: "2026-10-28" },
    newUsers: { total: 189, byDay: [day("2026-10-01", 189)] },
    activeUsers: { total: 143 },
    cycleReports: { total: 77, byDay: [day("2026-10-01", 77)] },
    conversations: { total: 77, byDay: CONVERSATIONS_BY_DAY },
    retention: { newUsersInRange: 189, returned: 80, rate: 80 / 189, unconfirmedCount: 3 },
    funnel: {
      registered: 200,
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
      byPlan: [],
      mrrInCents: 486_000_000,
    },
    profileTiers: { bienestar: 61, clinico: 23 },
    ...overrides,
  };
}

const EMPTY_STATS = buildStats({
  conversations: { total: 0, byDay: [day("2026-10-01", 0), day("2026-10-02", 0)] },
  funnel: {
    registered: 0,
    confirmed: 0,
    onboardingStarted: 0,
    onboardingCompleted: 0,
    firstCycleReport: 0,
    firstConversation: 0,
    activeSubscription: 0,
  },
});

async function openConversations(page: Page, stats: unknown = buildStats()) {
  await seedAuthToken(page);
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
  await page.route(isStats, (route) => fulfillJson(route, stats));
  await page.goto(`${BASE_URL}${CONVERSATIONS_PATH}`);
}

test.describe("Conversaciones — AC-1 KPIs y bloques con datos", () => {
  test("encabezado, Uso del chat y Conversaciones por semana con las cifras del mock", async ({ page }) => {
    await openConversations(page);
    await expect(page.getByTestId("conversations-content")).toBeVisible();

    await expect(page.getByRole("heading", { name: "Conversaciones", level: 1 })).toBeVisible();
    const header = page.getByTestId("admin-page-header");
    await expect(header).toContainText(
      "¿Lila le está sirviendo a la gente? · temas solo en agregado, nunca el contenido",
    );
    await expect(header.getByTestId("range-selector")).toBeVisible();

    const usage = page.getByTestId("conversations-usage");
    await expect(usage.getByRole("heading", { name: "Uso del chat", level: 2 })).toBeVisible();
    await expect(usage).toContainText("Últimos 30 días");
    await expect(page.getByTestId("kpi-chat-users-value")).toHaveText(/35\s%/);
    await expect(page.getByTestId("kpi-chat-users")).toContainText("70 de 200 usuarias");
    await expect(page.getByTestId("conversations-usage-empty")).toHaveCount(0);

    const weekly = page.getByTestId("conversations-weekly");
    await expect(weekly.getByRole("heading", { name: "Conversaciones por semana", level: 3 })).toBeVisible();
    const weeks = page.getByTestId("conversations-week");
    await expect(weeks).toHaveCount(4);
    const expected = [
      ["5 oct", "15 conversaciones"],
      ["12 oct", "20 conversaciones"],
      ["19 oct", "12 conversaciones"],
      ["26 oct", "30 conversaciones"],
    ];
    for (const [index, [start, text]] of expected.entries()) {
      await expect(weeks.nth(index)).toContainText(`Semana del ${start}: ${text}`);
    }
    await expect(page.getByRole("list", { name: "Conversaciones por semana" })).toBeVisible();
  });

  test("Del chat a Premium: sólo el primer paso trae cifra, y los KPI informativos no son enlaces", async ({ page }) => {
    await openConversations(page);
    await expect(page.getByTestId("conversations-content")).toBeVisible();

    const used = page.getByTestId("chat-funnel-row-used");
    await expect(used).toContainText("Usaron el chat");
    await expect(used).toContainText("70");
    await expect(used).toContainText(/100\s%/);
    for (const id of ["returned", "capped", "premium"]) {
      await expect(page.getByTestId(`chat-funnel-row-${id}`).getByTestId("missing-value")).toHaveText(
        "No disponible aún",
      );
    }
    await expect(page.getByTestId("conversations-funnel")).not.toContainText("64");
    await expect(page.getByTestId("conversations-funnel").getByRole("link")).toHaveCount(0);
    await expect(page.getByTestId("conversations-usage").getByRole("link")).toHaveCount(0);
  });
});

test.describe("Conversaciones — KPI y tarjetas sin dato dicen «No disponible aún»", () => {
  test("no se inventan cifras ni temas, y la privacidad queda explícita", async ({ page }) => {
    await openConversations(page);
    await expect(page.getByTestId("conversations-content")).toBeVisible();

    for (const id of ["kpi-conversations-per-user", "kpi-useful-answers", "kpi-free-at-cap"]) {
      await expect(page.getByTestId(id).getByTestId("missing-value")).toHaveText(
        "No disponible aún",
      );
    }
    await expect(page.getByTestId("kpi-free-at-cap")).toContainText("Free en el tope de 3 mensajes");
    // Sin filtro que la respalde: es una caja, no un enlace.
    await expect(page.getByTestId("kpi-free-at-cap")).not.toHaveAttribute("href", /.*/);
    for (const id of ["kpi-chat-users", "kpi-conversations-per-user", "kpi-useful-answers"]) {
      await expect(page.getByTestId(`${id}-variation-missing`)).toContainText("No disponible aún");
    }

    for (const key of ["topics", "review"]) {
      await expect(page.getByTestId(`conversations-${key}-missing`)).toContainText("No disponible aún");
      await expect(page.getByTestId(`conversations-${key}`)).toContainText(
        "nunca el contenido de las conversaciones",
      );
    }
    await expect(page.getByTestId("conversations-topics")).not.toContainText("Dolor menstrual");
    await expect(page.getByTestId("conversations-review")).not.toContainText("Se revisa el tema");
  });

  test("el ⓘ de una tarjeta sin dato explica qué mostrará", async ({ page }) => {
    await openConversations(page);
    await expect(page.getByTestId("conversations-content")).toBeVisible();
    await page.getByTestId("conversations-topics-definition-trigger").focus();
    await expect(page.getByTestId("conversations-topics-definition")).toBeVisible();
    await expect(page.getByTestId("conversations-topics-definition")).toContainText("temas más conversados");
  });

  test("denominador 0: «Usan el chat» muestra guion, no 0 %", async ({ page }) => {
    await openConversations(page, EMPTY_STATS);
    await expect(page.getByTestId("kpi-chat-users-value")).toHaveText("—");
  });
});

test.describe("Conversaciones — AC-2 carga, error y vacío", () => {
  test("mientras responde: esqueleto por bloque con su título", async ({ page }) => {
    await seedAuthToken(page);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, async (route) => {
      await gate;
      await fulfillJson(route, buildStats());
    });
    await page.goto(`${BASE_URL}${CONVERSATIONS_PATH}`);
    await expect(page.getByTestId("conversations-loading")).toBeVisible();
    for (const key of ["usage", "weekly", "topics", "funnel", "review"]) {
      await expect(page.getByTestId(`conversations-${key}-loading`)).toBeVisible();
    }
    await expect(page.getByTestId("conversations-weekly-block")).toContainText("Conversaciones por semana");
    release();
    await expect(page.getByTestId("conversations-content")).toBeVisible();
    await expect(page.getByTestId("conversations-loading")).toHaveCount(0);
  });

  test("error: mensaje global y por bloque, y Reintentar vuelve a pedir", async ({ page }) => {
    await seedAuthToken(page);
    let failing = true;
    let calls = 0;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => {
      calls += 1;
      return failing ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, buildStats());
    });
    await page.goto(`${BASE_URL}${CONVERSATIONS_PATH}`);
    await expect(page.getByTestId("conversations-error")).toContainText(
      "No pudimos cargar las conversaciones.",
    );
    await expect(page.getByTestId("conversations-funnel-error")).toContainText(
      "No pudimos cargar «Del chat a Premium».",
    );
    await expect(page.getByTestId("conversations-content")).toHaveCount(0);
    const callsBeforeRetry = calls;
    failing = false;
    await page.getByTestId("conversations-funnel-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("conversations-content")).toBeVisible();
    expect(calls).toBeGreaterThan(callsBeforeRetry);
  });

  test("vacío: sin conversaciones en el rango, cada bloque lo dice", async ({ page }) => {
    await openConversations(page, EMPTY_STATS);
    await expect(page.getByTestId("conversations-usage-empty")).toContainText(
      "Nadie conversó con Lila en los últimos 30 días.",
    );
    await expect(page.getByTestId("conversations-weekly-empty")).toContainText(
      "Nadie conversó con Lila en los últimos 30 días.",
    );
    await expect(page.getByTestId("conversations-funnel-empty")).toContainText(
      "Nadie usó el chat en los últimos 30 días.",
    );
    await expect(page.getByTestId("conversations-week")).toHaveCount(0);
    await expect(page.getByTestId("chat-funnel-row-used")).toHaveCount(0);
    await expect(page.getByTestId("conversations-topics-missing")).toBeVisible();
  });

  test("rango de 7 días con una sola semana no dibuja barras sueltas", async ({ page }) => {
    await openConversations(
      page,
      buildStats({ conversations: { total: 9, byDay: [day("2026-10-27", 4), day("2026-10-28", 5)] } }, 7),
    );
    await expect(page.getByTestId("conversations-weekly-short-range")).toContainText("Con 7 días");
    await expect(page.getByTestId("conversations-week")).toHaveCount(0);
  });
});

test.describe("Conversaciones — rango 7/30/90", () => {
  test("cambiar el rango vuelve a pedir con days y actualiza el subtítulo", async ({ page }) => {
    await seedAuthToken(page);
    const requested: string[] = [];
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => {
      const days = new URL(route.request().url()).searchParams.get("days") ?? "";
      requested.push(days);
      return fulfillJson(route, buildStats({}, Number(days)));
    });
    await page.goto(`${BASE_URL}${CONVERSATIONS_PATH}`);
    await expect(page.getByTestId("conversations-usage")).toContainText("Últimos 30 días");

    for (const days of [7, 90]) {
      await page.getByTestId("range-selector").click();
      await page.getByRole("option", { name: `${days} días` }).click();
      await expect(page.getByTestId("conversations-usage")).toContainText(`Últimos ${days} días`);
    }
    // The first mount may ask twice (token hydration); what matters is the order that follows.
    expect(requested.slice(-2)).toEqual(["7", "90"]);
    expect(requested[0]).toBe("30");
  });
});

test.describe("Conversaciones — menú y acceso por rol", () => {
  test("el ítem está en Usuarias tras Registros de ciclo y queda activo", async ({ page }) => {
    await openConversations(page);
    await expect(page.getByTestId("conversations-content")).toBeVisible();
    const group = page.getByTestId("admin-sidebar").getByRole("link");
    await expect(group.nth(2)).toHaveText("Registros de ciclo");
    await expect(group.nth(3)).toHaveText("Conversaciones");
    await expect(group.nth(3)).toHaveAttribute("aria-current", "page");
    await expect(page.getByTestId("admin-sidebar").locator('a[aria-current="page"]')).toHaveCount(1);
  });

  test("una revisora médica sin rol admin no ve el ítem ni entra: va a Contenido", async ({ page }) => {
    await seedAuthToken(page, ["medical_reviewer"]);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
    await page.goto(`${BASE_URL}${CONVERSATIONS_PATH}`);
    await expect(page).toHaveURL(/\/admin\/content/);
    await expect(page.getByTestId("conversations-page")).toHaveCount(0);
    await expect(page.getByTestId("nav-item-conversations")).toHaveCount(0);
  });

  test("sin sesión vuelve al login", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}${CONVERSATIONS_PATH}`);
    await expect(page).toHaveURL(/\/admin$/);
  });
});

for (const width of [768, 375]) {
  test.describe(`Conversaciones — ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("apila los bloques sin desborde horizontal", async ({ page }) => {
      await openConversations(page, buildStats({}, 90));
      await expect(page.getByTestId("conversations-content")).toBeVisible();
      for (const id of ["conversations-usage", "conversations-weekly", "conversations-topics", "conversations-funnel", "conversations-review"]) {
        await expect(page.getByTestId(id)).toBeVisible();
      }
      const weekly = await page.getByTestId("conversations-weekly").boundingBox();
      const topics = await page.getByTestId("conversations-topics").boundingBox();
      const funnel = await page.getByTestId("conversations-funnel").boundingBox();
      const review = await page.getByTestId("conversations-review").boundingBox();
      expect(weekly && topics && funnel && review).toBeTruthy();
      expect(topics!.y).toBeGreaterThanOrEqual(weekly!.y + weekly!.height - 1);
      expect(review!.y).toBeGreaterThanOrEqual(funnel!.y + funnel!.height - 1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    });
  });
}

test.describe("Conversaciones — 375px con 8 pestañas", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("la pestaña «Chat» navega y ninguna etiqueta se corta", async ({ page }) => {
    await openConversations(page);
    const tabBar = page.getByTestId("admin-tab-bar");
    await expect(tabBar.getByRole("link")).toHaveCount(8);
    await expect(tabBar.getByTestId("tab-item-conversations")).toHaveAttribute("aria-current", "page");
    await expect(tabBar.getByRole("link", { name: "Chat" })).toBeVisible();
    const clipped = await tabBar.getByRole("link").evaluateAll((links) =>
      links.filter((link) => {
        const label = link.querySelector("span:last-child");
        return label ? label.scrollWidth > label.clientWidth : false;
      }).length,
    );
    expect(clipped).toBe(0);
  });
});
