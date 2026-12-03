import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";

// Admin "Respuestas del correo": every API call is mocked, nothing hits ms-lila.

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

const isSummary = (url: URL) =>
  url.pathname === "/admin/email-campaigns/nueva_version/summary";

const STATS = {
  range: { days: 30, from: "2026-09-09", to: "2026-10-08" },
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
  profileTiers: { bienestar: 0, clinico: 0 },
};

const SUMMARY = {
  campaign: "nueva_version",
  total: 10,
  p1: { se_me_olvida: 4, no_se_que_hacer: 3, algo_no_funciona: 1, no_registro_diario: 1, otra: 1 },
  p2: { si: 6, no: 3, no_sabia: 1 },
  p3: { recordatorios_fase: 5, chat_lila: 2, contenido_aprende: 2, resumen_patrones: 1 },
  interviewAccepted: 3,
};

const EMPTY_SUMMARY = {
  campaign: "nueva_version",
  total: 0,
  p1: { se_me_olvida: 0, no_se_que_hacer: 0, algo_no_funciona: 0, no_registro_diario: 0, otra: 0 },
  p2: { si: 0, no: 0, no_sabia: 0 },
  p3: { recordatorios_fase: 0, chat_lila: 0, contenido_aprende: 0, resumen_patrones: 0 },
  interviewAccepted: 0,
};

async function mockDashboard(page: Page) {
  await page.route(`${API_URL}/admin/dashboard/stats*`, (r) => fulfillJson(r, STATS));
  await page.route(
    (url) => url.pathname === "/admin/dashboard/users/recent",
    (r) => fulfillJson(r, []),
  );
  await page.route(
    (url) => url.pathname === "/admin/dashboard/users/attention",
    (r) => fulfillJson(r, []),
  );
}

test.describe("Respuestas del correo", () => {
  test.beforeEach(async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
  });

  test("AC-8 datos — conteos por pregunta y entrevistas aceptadas", async ({ page }) => {
    await page.route(isSummary, (r) => fulfillJson(r, SUMMARY));
    await page.goto(`${BASE_URL}/admin/dashboard`);

    const section = page.getByTestId("email-feedback-section");
    await expect(section.getByRole("heading", { name: "Respuestas del correo" })).toBeVisible();
    await expect(section).toContainText("10 respuestas");
    await expect(section).toContainText("¿Qué te impide entrar a Lila cada día?");
    await expect(page.getByTestId("email-feedback-p1-se_me_olvida")).toContainText("Se me olvida");
    await expect(page.getByTestId("email-feedback-p1-se_me_olvida")).toContainText("4");
    await expect(page.getByTestId("email-feedback-p2-no_sabia")).toContainText(
      "No sabía que había notificaciones",
    );
    await expect(page.getByTestId("email-feedback-p3-chat_lila")).toContainText("Hablar con Lila");
    await expect(page.getByTestId("email-feedback-interview")).toHaveText("Aceptaron entrevista: 3");
    await expect(section).not.toContainText("se_me_olvida");
  });

  test("AC-8 vacío — sin respuestas muestra el estado vacío", async ({ page }) => {
    await page.route(isSummary, (r) => fulfillJson(r, EMPTY_SUMMARY));
    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("email-feedback-empty")).toContainText("Aún no hay respuestas");
    await expect(page.getByTestId("email-feedback-p1")).toHaveCount(0);
  });

  test("AC-8 error — mensaje genérico y reintento carga los datos", async ({ page }) => {
    // A flag, not a call counter: React StrictMode double-runs the mount effect in dev.
    let shouldFail = true;
    await page.route(isSummary, (r) =>
      shouldFail
        ? fulfillJson(r, { message: "texto interno del BE" }, 403)
        : fulfillJson(r, SUMMARY),
    );
    await page.goto(`${BASE_URL}/admin/dashboard`);

    const error = page.getByTestId("email-feedback-error");
    await expect(error).toContainText("No pudimos cargar las respuestas del correo.");
    await expect(error).not.toContainText("texto interno del BE");

    shouldFail = false;
    await error.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("email-feedback-interview")).toHaveText("Aceptaron entrevista: 3");
  });
});

test.describe("Respuestas del correo 375px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("AC-8 sin scroll horizontal", async ({ page }) => {
    await seedAuthToken(page);
    await mockDashboard(page);
    await page.route(isSummary, (r) => fulfillJson(r, SUMMARY));
    await page.goto(`${BASE_URL}/admin/dashboard`);

    await expect(page.getByTestId("email-feedback-interview")).toBeVisible();
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(375);
  });
});
