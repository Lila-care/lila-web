import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";
const REPORTS_PATH = "/admin/reports";

// KAN-226 — Registros de ciclo (Figma 1219:667). Every API call is mocked with exact matchers.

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

// Four Monday-to-Sunday weeks: 14 sep (10+5), 21 sep (20), 28 sep (8+4), 5 oct (30).
const CYCLE_BY_DAY = [
  day("2026-09-14", 10),
  day("2026-09-15", 5),
  day("2026-09-22", 20),
  day("2026-09-29", 8),
  day("2026-10-01", 4),
  day("2026-10-06", 30),
];

function buildStats(overrides: Record<string, unknown> = {}, days = 30) {
  return {
    range: { days, from: "2026-09-09", to: "2026-10-08" },
    newUsers: { total: 189, byDay: [day("2026-10-01", 189)] },
    activeUsers: { total: 143 },
    cycleReports: { total: 77, byDay: CYCLE_BY_DAY },
    conversations: { total: 30, byDay: [day("2026-10-01", 30)] },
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
      byPlan: [],
      mrrInCents: 486_000_000,
    },
    profileTiers: { bienestar: 61, clinico: 23 },
    ...overrides,
  };
}

const EMPTY_STATS = buildStats({
  cycleReports: { total: 0, byDay: [day("2026-10-01", 0), day("2026-10-02", 0)] },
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

async function openReports(page: Page, stats: unknown = buildStats()) {
  await seedAuthToken(page);
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
  await page.route(isStats, (route) => fulfillJson(route, stats));
  await page.goto(`${BASE_URL}${REPORTS_PATH}`);
}

test.describe("Registros de ciclo — AC-1 KPIs y bloques con datos", () => {
  test("encabezado, Hábito de registro y Registros por semana con las cifras del mock", async ({ page }) => {
    await openReports(page);
    await expect(page.getByTestId("records-content")).toBeVisible();

    await expect(page.getByRole("heading", { name: "Registros de ciclo", level: 1 })).toBeVisible();
    const header = page.getByTestId("admin-page-header");
    await expect(header).toContainText(
      "¿Se está formando el hábito de registrar? · datos de salud solo en agregado",
    );
    await expect(header.getByTestId("range-selector")).toBeVisible();

    const habit = page.getByTestId("records-habit");
    await expect(habit.getByRole("heading", { name: "Hábito de registro", level: 2 })).toBeVisible();
    await expect(habit).toContainText("Últimos 30 días");
    await expect(page.getByTestId("kpi-cycle-coverage-value")).toHaveText(/42\s%/);
    await expect(page.getByTestId("kpi-cycle-coverage")).toContainText("80 de 189 usuarias");
    await expect(page.getByTestId("records-habit-empty")).toHaveCount(0);

    const weekly = page.getByTestId("records-weekly");
    await expect(weekly.getByRole("heading", { name: "Registros por semana", level: 3 })).toBeVisible();
    const weeks = page.getByTestId("records-week");
    await expect(weeks).toHaveCount(4);
    await expect(weeks.nth(0)).toContainText("15");
    await expect(weeks.nth(0)).toContainText("14 sep");
    await expect(weeks.nth(1)).toContainText("20");
    await expect(weeks.nth(1)).toContainText("21 sep");
    await expect(weeks.nth(2)).toContainText("12");
    await expect(weeks.nth(2)).toContainText("28 sep");
    await expect(weeks.nth(3)).toContainText("30");
    await expect(weeks.nth(3)).toContainText("5 oct");
  });

  test("los KPI informativos no son enlaces y el desglose diario sigue accesible", async ({ page }) => {
    await openReports(page);
    await expect(page.getByTestId("records-content")).toBeVisible();
    await expect(page.getByTestId("records-habit").getByRole("link")).toHaveCount(0);

    const breakdown = page.getByTestId("reports-content");
    await expect(page.getByTestId("report-row")).toHaveCount(1);
    await expect(breakdown).toContainText("Desglose diario de actividad");
    await breakdown.getByText("Desglose diario de actividad").click();
    await expect(page.getByTestId("report-row").first()).toBeVisible();
    await expect(page.getByTestId("report-row").first()).toContainText("189");
  });
});

test.describe("Registros de ciclo — AC-2 sin dato dice «No disponible aún»", () => {
  test("cada KPI y tarjeta sin dato en el backend lo indica y no inventa cifras", async ({ page }) => {
    await openReports(page);
    await expect(page.getByTestId("records-content")).toBeVisible();

    for (const id of ["kpi-records-per-user", "kpi-complete-records", "kpi-missed-period"]) {
      await expect(page.getByTestId(id).getByTestId("missing-value")).toHaveText(
        "No disponible aún",
      );
    }
    await expect(page.getByTestId("kpi-missed-period")).toContainText("No registraron su periodo");
    // La tarjeta no tiene filtro que la respalde: no es un enlace.
    await expect(page.getByTestId("kpi-missed-period")).not.toHaveAttribute("href", /.*/);
    await expect(page.getByTestId("kpi-cycle-coverage-variation-missing")).toContainText(
      "No disponible aún",
    );

    for (const key of ["symptoms", "phases", "cycleLength"]) {
      await expect(page.getByTestId(`records-${key}-missing`)).toContainText("No disponible aún");
    }
    await expect(page.getByTestId("records-symptoms")).toContainText(
      "Nunca se muestra el síntoma de una usuaria concreta (Ley 1581)",
    );
    await expect(page.getByTestId("records-symptoms")).not.toContainText("Cólicos");
    await expect(page.getByTestId("records-phases")).not.toContainText("Menstrual");
  });

  test("el ⓘ de una tarjeta sin dato explica qué mostrará", async ({ page }) => {
    await openReports(page);
    await expect(page.getByTestId("records-content")).toBeVisible();
    await page.getByTestId("records-phases-definition-trigger").focus();
    await expect(page.getByTestId("records-phases-definition")).toBeVisible();
    await expect(page.getByTestId("records-phases-definition")).toContainText("fase del ciclo");
  });

  test("denominador 0: «Con ciclo registrado» muestra guion, no 0 %", async ({ page }) => {
    await openReports(page, EMPTY_STATS);
    await expect(page.getByTestId("kpi-cycle-coverage-value")).toHaveText("—");
  });
});

test.describe("Registros de ciclo — AC-3 carga, error y vacío", () => {
  test("mientras responde: esqueleto por bloque con su título", async ({ page }) => {
    await seedAuthToken(page);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, async (route) => {
      await gate;
      await fulfillJson(route, buildStats());
    });
    await page.goto(`${BASE_URL}${REPORTS_PATH}`);
    await expect(page.getByTestId("reports-loading")).toBeVisible();
    for (const key of ["habit", "weekly", "symptoms", "phases", "cycleLength"]) {
      await expect(page.getByTestId(`records-${key}-loading`)).toBeVisible();
    }
    await expect(page.getByTestId("records-weekly-block")).toContainText("Registros por semana");
    release();
    await expect(page.getByTestId("records-content")).toBeVisible();
    await expect(page.getByTestId("reports-loading")).toHaveCount(0);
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
    await page.goto(`${BASE_URL}${REPORTS_PATH}`);
    const error = page.getByTestId("reports-error");
    await expect(error).toContainText("No pudimos cargar los registros de ciclo.");
    await expect(page.getByTestId("records-weekly-error")).toContainText(
      "No pudimos cargar «Registros por semana».",
    );
    await expect(page.getByTestId("records-content")).toHaveCount(0);
    const callsBeforeRetry = calls;
    failing = false;
    await page.getByTestId("records-weekly-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("records-content")).toBeVisible();
    expect(calls).toBeGreaterThan(callsBeforeRetry);
  });

  test("vacío: sin registros en el rango, cada bloque lo dice", async ({ page }) => {
    await openReports(page, EMPTY_STATS);
    await expect(page.getByTestId("records-habit-empty")).toContainText(
      "Nadie registró un ciclo en los últimos 30 días.",
    );
    await expect(page.getByTestId("records-weekly-empty")).toContainText(
      "Nadie registró un ciclo en los últimos 30 días.",
    );
    await expect(page.getByTestId("records-week")).toHaveCount(0);
    await expect(page.getByTestId("records-symptoms-missing")).toBeVisible();
  });

  test("rango de 7 días con una sola semana no dibuja barras sueltas", async ({ page }) => {
    await openReports(
      page,
      buildStats({ cycleReports: { total: 9, byDay: [day("2026-10-06", 4), day("2026-10-07", 5)] } }, 7),
    );
    await expect(page.getByTestId("records-weekly-short-range")).toContainText("Con 7 días");
    await expect(page.getByTestId("records-week")).toHaveCount(0);
  });
});

test.describe("Registros de ciclo — rango 7/30/90", () => {
  test("cambiar el rango vuelve a pedir con days y actualiza el subtítulo", async ({ page }) => {
    await seedAuthToken(page);
    const requested: string[] = [];
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => {
      const days = new URL(route.request().url()).searchParams.get("days") ?? "";
      requested.push(days);
      return fulfillJson(route, buildStats({}, Number(days)));
    });
    await page.goto(`${BASE_URL}${REPORTS_PATH}`);
    await expect(page.getByTestId("records-habit")).toContainText("Últimos 30 días");

    for (const days of [7, 90]) {
      await page.getByTestId("range-selector").click();
      await page.getByRole("option", { name: `${days} días` }).click();
      await expect(page.getByTestId("records-habit")).toContainText(`Últimos ${days} días`);
    }
    // The first mount may ask twice (token hydration); what matters is the order that follows.
    expect(requested.slice(-2)).toEqual(["7", "90"]);
    expect(requested[0]).toBe("30");
  });
});

test.describe("Registros de ciclo — acceso por rol", () => {
  test("una revisora médica sin rol admin no entra: va a Contenido", async ({ page }) => {
    await seedAuthToken(page, ["medical_reviewer"]);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
    await page.goto(`${BASE_URL}${REPORTS_PATH}`);
    await expect(page).toHaveURL(/\/admin\/content/);
    await expect(page.getByTestId("reports-page")).toHaveCount(0);
  });

  test("sin sesión vuelve al login", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}${REPORTS_PATH}`);
    await expect(page).toHaveURL(/\/admin$/);
  });
});

for (const width of [768, 375]) {
  test.describe(`Registros de ciclo — ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("apila los bloques sin desborde horizontal", async ({ page }) => {
      await openReports(page, buildStats({}, 90));
      await expect(page.getByTestId("records-content")).toBeVisible();
      for (const id of ["records-habit", "records-weekly", "records-symptoms", "records-phases", "records-cycleLength"]) {
        await expect(page.getByTestId(id)).toBeVisible();
      }
      const missed = await page.getByTestId("kpi-missed-period").boundingBox();
      const weekly = await page.getByTestId("records-weekly").boundingBox();
      const symptoms = await page.getByTestId("records-symptoms").boundingBox();
      expect(missed && weekly && symptoms).toBeTruthy();
      expect(symptoms!.y).toBeGreaterThanOrEqual(weekly!.y + weekly!.height - 1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    });
  });
}
