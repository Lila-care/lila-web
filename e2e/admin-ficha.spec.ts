import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";

// KAN-224 — Ficha de usuaria con alerta según el motivo (Figma 1217:945 + 04a..04e). Every API
// call is mocked with exact-path matchers; the BE endpoints are never hit.

async function fulfillJson(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

function fakeIdToken(): string {
  const encode = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const payload = { sub: "admin-e2e", exp: Math.floor(Date.now() / 1000) + 3600, email: "admin@lila.app" };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.fakesignature`;
}

async function seedAuthToken(page: Page) {
  await page.goto(BASE_URL);
  await page.evaluate((t) => localStorage.setItem("lila_id_token", t), fakeIdToken());
}

const isUsersList = (url: URL) => url.pathname === "/admin/dashboard/users";
const isStats = (url: URL) => url.pathname === "/admin/dashboard/stats";
const isAttention = (url: URL) => url.pathname === "/admin/dashboard/users/attention";
const isUserDetail = (url: URL) =>
  /^\/admin\/dashboard\/users\/(?!recent$|attention$)[^/]+$/.test(url.pathname);

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString();
const NO_PAYMENT = null;

function buildDetail(overrides: Record<string, unknown> = {}) {
  const base = {
    userId: "u1",
    email: "marta.silva@example.com",
    createdAt: "2026-10-05T19:22:00.000Z",
    accountStatus: "confirmed",
    provider: "password",
    stage: "subscribed",
    onboarding: null,
    conversations: 6,
    cycleReports: 14,
    lastActivityAt: daysAgo(5),
    subscriptionStatus: "active",
    checkoutAttempts: 0,
    attentionReason: null,
    tiers: [],
    timeline: [
      ["registered", "2026-10-05T19:00:00.000Z"],
      ["confirmed", "2026-10-05T19:05:00.000Z"],
      ["onboarding_started", "2026-10-05T19:06:00.000Z"],
      ["onboarding_completed", "2026-10-05T19:15:00.000Z"],
      ["first_cycle_report", "2026-10-06T08:00:00.000Z"],
      ["first_conversation", "2026-10-06T09:00:00.000Z"],
      ["subscription", "2026-10-05T19:22:00.000Z"],
    ].map(([key, reachedAt]) => ({ key, reachedAt })),
    stoppedAt: null,
    summary: {
      conversations: 6,
      cycleReports: 14,
      plan: { planId: "p1", name: "Premium" },
      subscriptionStatus: "active",
      lastPayment: { amountInCents: 7_600_000, paidAt: "2026-11-05T15:00:00.000Z" },
    },
  };
  return { ...base, ...overrides };
}

const ONBOARDING_7_OF_18 = (updatedDaysAgo: number) => ({
  currentQuestionIndex: 7,
  totalQuestions: 18,
  startedAt: daysAgo(updatedDaysAgo + 1),
  updatedAt: daysAgo(updatedDaysAgo),
});

const STALLED = {
  stage: "onboarding_in_progress",
  onboarding: ONBOARDING_7_OF_18(3),
  subscriptionStatus: "none",
  lastActivityAt: daysAgo(3),
  attentionReason: "onboarding_stalled",
  stoppedAt: "onboarding_question_reached",
  timeline: [
    { key: "registered", reachedAt: daysAgo(4) },
    { key: "confirmed", reachedAt: daysAgo(4) },
    { key: "onboarding_started", reachedAt: daysAgo(3) },
    { key: "onboarding_question_reached", reachedAt: null, detail: "7/18" },
  ],
  summary: { conversations: 0, cycleReports: 0, plan: null, subscriptionStatus: "none", lastPayment: NO_PAYMENT },
  conversations: 0,
  cycleReports: 0,
};

const UNCONFIRMED = {
  email: "lucia.paredes@gmail.con",
  accountStatus: "unconfirmed",
  stage: "unconfirmed",
  subscriptionStatus: "none",
  lastActivityAt: null,
  createdAt: daysAgo(2),
  attentionReason: "unconfirmed_email",
  stoppedAt: "confirmed",
  timeline: [{ key: "registered", reachedAt: daysAgo(2) }, { key: "confirmed", reachedAt: null }],
  summary: { conversations: 0, cycleReports: 0, plan: null, subscriptionStatus: "none", lastPayment: NO_PAYMENT },
  conversations: 0,
  cycleReports: 0,
};

const PAST_DUE = {
  subscriptionStatus: "past_due",
  attentionReason: "past_due",
  summary: {
    conversations: 6,
    cycleReports: 14,
    plan: { planId: "p1", name: "Premium" },
    subscriptionStatus: "past_due",
    lastPayment: { amountInCents: 7_600_000, paidAt: "2026-11-05T15:00:00.000Z" },
  },
};

const PREMIUM_IDLE = { lastActivityAt: daysAgo(31) };

interface Mocks {
  details: Record<string, unknown>;
  attention?: unknown[];
}

function listItem(detail: Record<string, unknown>) {
  const { tiers, timeline, stoppedAt, summary, ...item } = detail;
  void tiers; void timeline; void stoppedAt; void summary;
  return item;
}

async function mockApi(page: Page, mocks: Mocks) {
  // Whatever this spec does not mock fails cleanly instead of returning a wrong shape.
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
  await page.route(isStats, (route) =>
    fulfillJson(route, {
      range: { days: 30, from: "2026-09-09", to: "2026-10-08" },
      newUsers: { total: 1, byDay: [] },
      activeUsers: { total: 1 },
      cycleReports: { total: 1, byDay: [] },
      conversations: { total: 1, byDay: [] },
      retention: { newUsersInRange: 1, returned: 1, rate: 1, unconfirmedCount: 0 },
      funnel: { registered: 1, confirmed: 1, onboardingStarted: 1, onboardingCompleted: 1, firstCycleReport: 1, firstConversation: 1, activeSubscription: 1 },
      subscriptions: { totalSubscribers: 0, byStatus: { active: 0, past_due: 0, canceled: 0 }, byPlan: [], mrrInCents: 0 },
      profileTiers: { bienestar: 0, clinico: 0 },
    }),
  );
  const rows = Object.values(mocks.details).map((d) => listItem(d as Record<string, unknown>));
  await page.route(isUsersList, (route) => {
    const limit = new URL(route.request().url()).searchParams.get("limit");
    return fulfillJson(route, { data: limit === "1" ? [] : rows, total: rows.length, page: 1, limit: Number(limit), totalPages: 1 });
  });
  await page.route(isAttention, (route) => fulfillJson(route, mocks.attention ?? []));
  await page.route(isUserDetail, (route) => {
    const id = decodeURIComponent(new URL(route.request().url()).pathname.split("/").pop() ?? "");
    const detail = mocks.details[id];
    return detail ? fulfillJson(route, detail) : fulfillJson(route, { message: "Not Found" }, 404);
  });
}

async function openFicha(page: Page, detail: Record<string, unknown>, path = "/admin/users") {
  await seedAuthToken(page);
  await mockApi(page, { details: { [String(detail.userId)]: detail } });
  await page.goto(`${BASE_URL}${path}?user=${detail.userId}`);
  await expect(page.getByTestId("user-panel")).toBeVisible();
  await expect(page.getByTestId("user-panel-loading")).toHaveCount(0);
}

async function expectNoHorizontalOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

const REASONS = [
  {
    name: "pago vencido",
    detail: buildDetail({ ...PAST_DUE, lastActivityAt: daysAgo(5) }),
    kind: "past_due",
    body: ["Su renovación de Premium no se procesó.", "Su último pago fue de", "Sigue usando la app"],
    action: "Enviar recordatorio de pago",
    badge: "past_due",
  },
  {
    name: "onboarding detenido",
    detail: buildDetail({ ...STALLED, email: "ana.torres@example.com" }),
    kind: "onboarding_stalled",
    body: ["se detuvo en la pregunta 7 de 18", "hace 3 días"],
    action: "Enviar ayuda con la pregunta 7",
    badge: "onboarding",
  },
  {
    name: "correo sin confirmar (con typo)",
    detail: buildDetail(UNCONFIRMED),
    kind: "unconfirmed_email",
    body: ["Nunca confirmó su correo", "“.con” en vez de “.com”", "¿posible error de tipeo?"],
    action: "Corregir correo y reenviar confirmación",
    badge: "unconfirmed",
  },
  {
    name: "Premium inactiva",
    detail: buildDetail({ ...PREMIUM_IDLE, email: "maria.camila@example.com" }),
    kind: "premium_inactive",
    body: ["Paga Premium pero lleva 31 días sin actividad registrada."],
    action: "Enviar mensaje de reactivación",
    badge: "inactive",
  },
  {
    name: "pago abandonado (sin frame propio)",
    detail: buildDetail({ subscriptionStatus: "none", stage: "onboarding_completed", checkoutAttempts: 2, attentionReason: "checkout_abandoned", lastActivityAt: daysAgo(1), summary: { conversations: 1, cycleReports: 1, plan: null, subscriptionStatus: "none", lastPayment: NO_PAYMENT } }),
    kind: "checkout_abandoned",
    body: ["Abrió el pago pero no lo completó (2 intentos)."],
    action: "Enviar recordatorio para completar el pago",
    badge: "active",
  },
  {
    name: "En riesgo: terminó el onboarding y lleva 9 días sin actividad (Figma 04)",
    detail: buildDetail({ subscriptionStatus: "none", stage: "onboarding_completed", lastActivityAt: daysAgo(9), email: "rosa.herrera@example.com", summary: { conversations: 3, cycleReports: 0, plan: null, subscriptionStatus: "none", lastPayment: NO_PAYMENT }, conversations: 3, cycleReports: 0 }),
    kind: "at_risk",
    body: ["Completó el onboarding pero lleva 9 días sin actividad registrada."],
    action: "Enviar mensaje de bienvenida",
    badge: "at_risk",
  },
  {
    name: "sin actividad en 24 h",
    detail: buildDetail({ subscriptionStatus: "none", stage: "no_onboarding", attentionReason: "inactive_24h", lastActivityAt: null, timeline: [{ key: "registered", reachedAt: daysAgo(2) }], summary: { conversations: 0, cycleReports: 0, plan: null, subscriptionStatus: "none", lastPayment: NO_PAYMENT }, conversations: 0, cycleReports: 0 }),
    kind: "inactive_24h",
    body: ["Se registró hace más de 24 h y todavía no hizo nada en la app."],
    action: "Enviar mensaje de bienvenida",
    badge: "inactive",
  },
];

test.describe("Ficha — AC-1 alerta con el motivo y su acción", () => {
  for (const reason of REASONS) {
    test(`${reason.name}`, async ({ page }) => {
      await openFicha(page, reason.detail);

      const alert = page.getByTestId("user-alert");
      await expect(alert).toHaveAttribute("data-alert-kind", reason.kind);
      await expect(alert.getByRole("heading", { name: reason.kind === "at_risk" ? "Situación de la usuaria" : "Por qué está en “Requieren atención”" })).toBeVisible();
      for (const text of reason.body) await expect(alert).toContainText(text);
      // La acción sugerida no tiene endpoint: se ve, pero deshabilitada y con el motivo.
      const action = alert.getByRole("button", { name: reason.action });
      await expect(action).toBeDisabled();
      await expect(alert.getByTestId("user-alert-action-note")).toHaveText("No disponible aún");
      await expect(page.getByTestId("user-no-alerts")).toHaveCount(0);
      await expect(page.getByTestId("user-panel").getByTestId(`status-badge-${reason.badge}`)).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(String(reason.detail.email));
    });
  }

  test("el aviso de typo del correo sigue visible y marcado", async ({ page }) => {
    await openFicha(page, buildDetail(UNCONFIRMED));
    await expect(page.getByTestId("user-panel-typo")).toHaveText("¿posible error de tipeo?");
  });

  test("correo sin confirmar sin typo: motivo y acción propios", async ({ page }) => {
    await openFicha(page, buildDetail({ ...UNCONFIRMED, email: "lucia@gmail.com" }));
    await expect(page.getByTestId("user-alert")).toContainText("Todavía no confirmó su correo");
    await expect(page.getByTestId("user-panel-typo")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Reenviar confirmación" })).toBeDisabled();
  });
});

test.describe("Ficha — AC-2 sin alertas", () => {
  test("usuaria activa: sin bloque de alerta, el resto de la ficha intacto", async ({ page }) => {
    await openFicha(page, buildDetail({ lastActivityAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() }));

    await expect(page.getByTestId("user-alert")).toHaveCount(0);
    await expect(page.getByTestId("user-alert-action")).toHaveCount(0);
    await expect(page.getByTestId("user-no-alerts")).toContainText("Sin alertas");
    await expect(page.getByTestId("user-panel").getByTestId("status-badge-active")).toBeVisible();
    for (const id of ["user-usage", "user-activation", "user-panel-timeline", "user-contact", "user-account", "user-notify", "user-panel-privacy"]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
  });
});

test.describe("Ficha — AC-4 varios motivos: gana el de mayor prioridad", () => {
  const cases = [
    {
      name: "pago vencido + onboarding detenido + correo sin confirmar → Pago vencido",
      detail: buildDetail({ ...STALLED, ...PAST_DUE, accountStatus: "unconfirmed", createdAt: daysAgo(4), attentionReason: "past_due" }),
      kind: "past_due",
    },
    {
      name: "onboarding detenido + correo sin confirmar (el BE dice correo) → Onboarding detenido",
      detail: buildDetail({ ...STALLED, accountStatus: "unconfirmed", createdAt: daysAgo(4), attentionReason: "unconfirmed_email" }),
      kind: "onboarding_stalled",
    },
    {
      name: "correo sin confirmar + Premium inactiva → Correo sin confirmar",
      detail: buildDetail({ ...PREMIUM_IDLE, accountStatus: "unconfirmed", createdAt: daysAgo(40), attentionReason: null }),
      kind: "unconfirmed_email",
    },
    {
      name: "Premium inactiva + pago abandonado → Premium inactiva",
      detail: buildDetail({ ...PREMIUM_IDLE, checkoutAttempts: 1, attentionReason: "checkout_abandoned" }),
      kind: "premium_inactive",
    },
    {
      name: "pago vencido + Premium inactiva → Pago vencido",
      detail: buildDetail({ ...PAST_DUE, ...PREMIUM_IDLE }),
      kind: "past_due",
    },
  ];
  for (const item of cases) {
    test(item.name, async ({ page }) => {
      await openFicha(page, item.detail);
      await expect(page.getByTestId("user-alert")).toHaveAttribute("data-alert-kind", item.kind);
      await expect(page.getByTestId("user-alert")).toHaveCount(1);
    });
  }
});

test.describe("Ficha — contenido real y «No disponible aún»", () => {
  test("lo real se muestra; lo que el backend no tiene no se inventa", async ({ page }) => {
    await openFicha(page, buildDetail({ ...PAST_DUE }));

    await expect(page.getByTestId("summary-cycle-reports")).toContainText("14");
    await expect(page.getByTestId("summary-conversations")).toContainText("6");
    await expect(page.getByTestId("usage-diary")).toContainText("No disponible aún");
    await expect(page.getByTestId("usage-extra")).toContainText("Monto pendiente");
    await expect(page.getByTestId("usage-extra")).toContainText("No disponible aún");
    await expect(page.getByTestId("user-panel")).not.toContainText("76.000 vencido");
    await expect(page.getByTestId("summary-plan")).toContainText("Premium");
    await expect(page.getByTestId("summary-last-payment")).toContainText("5 nov");
    await expect(page.getByTestId("account-origin")).toContainText("No disponible aún");
    await expect(page.getByTestId("account-device")).toContainText("No disponible aún");
    await expect(page.getByTestId("account-phase")).toContainText("No se muestra (privacidad)");
    await expect(page.getByTestId("user-panel-meta")).toContainText("Ingresó con contraseña");
    // Subtítulo: plan · desde (fecha de suscripción) · última actividad.
    await expect(page.getByTestId("user-panel").getByTestId("admin-page-header")).toContainText("Premium · desde el 5 oct · última actividad hace 5 días");
  });

  test("Seguimiento de contacto: tarjeta con controles deshabilitados", async ({ page }) => {
    await openFicha(page, buildDetail({ ...PAST_DUE }));
    const contact = page.getByTestId("user-contact");
    await expect(contact.getByTestId("user-contact-unavailable")).toHaveText("No disponible aún");
    for (const label of ["Canal", "Resultado", "Motivo de abandono", "Nota"]) {
      await expect(contact.getByLabel(label, { exact: true })).toBeDisabled();
    }
    await expect(contact.getByRole("button", { name: "Guardar contacto" })).toBeDisabled();
  });

  test("progreso de activación y línea de tiempo con los hitos reales", async ({ page }) => {
    await openFicha(page, buildDetail({ ...STALLED }));
    await expect(page.getByTestId("activation-step-registered")).toHaveAttribute("data-state", "done");
    await expect(page.getByTestId("activation-step-confirmed")).toHaveAttribute("data-state", "done");
    await expect(page.getByTestId("activation-step-onboarding")).toHaveAttribute("data-state", "stopped");
    await expect(page.getByTestId("activation-step-activated")).toHaveAttribute("data-state", "pending");
    await expect(page.getByTestId("usage-extra")).toContainText("7 de 18");
    await expect(page.getByTestId("timeline-onboarding_started")).toContainText("Empezó el onboarding");
    await expect(page.getByTestId("timeline-onboarding_question_reached")).toHaveCount(0);
  });

  test("«Activada» exige un primer registro de ciclo: con sólo conversaciones sigue pendiente", async ({ page }) => {
    await openFicha(page, buildDetail({ lastActivityAt: daysAgo(1), timeline: [["registered", daysAgo(9)], ["confirmed", daysAgo(9)], ["onboarding_completed", daysAgo(9)], ["first_conversation", daysAgo(5)]].map(([key, reachedAt]) => ({ key, reachedAt })) }));
    await expect(page.getByTestId("activation-step-first_cycle_report")).toHaveAttribute("data-state", "pending");
    await expect(page.getByTestId("activation-step-activated")).toHaveAttribute("data-state", "pending");
  });

  test("usuaria completa: los cinco pasos listos", async ({ page }) => {
    await openFicha(page, buildDetail());
    for (const key of ["registered", "confirmed", "onboarding", "first_cycle_report", "activated"]) {
      await expect(page.getByTestId(`activation-step-${key}`)).toHaveAttribute("data-state", "done");
    }
  });

  test("estados: carga, error con reintento y no encontrada", async ({ page }) => {
    await seedAuthToken(page);
    let fail = true;
    await mockApi(page, { details: { u1: buildDetail() } });
    await page.route(isUserDetail, (route) => {
      if (route.request().url().includes("/ghost")) return fulfillJson(route, { message: "Not Found" }, 404);
      return fail ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, buildDetail());
    });
    await page.goto(`${BASE_URL}/admin/users?user=u1`);
    await expect(page.getByTestId("user-panel-error")).toBeVisible();
    fail = false;
    await page.getByTestId("user-panel-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("user-no-alerts").or(page.getByTestId("user-alert"))).toBeVisible();
    await page.goto(`${BASE_URL}/admin/users?user=ghost`);
    await expect(page.getByTestId("user-panel-not-found")).toBeVisible();
  });
});

test.describe("Ficha — apertura, volver y filtros", () => {
  test("desde la fila de Usuarias: breadcrumb con el estado, volver conserva los filtros", async ({ page }) => {
    await seedAuthToken(page);
    await mockApi(page, { details: { u1: buildDetail(UNCONFIRMED) } });
    await page.goto(`${BASE_URL}/admin/users?stage=unconfirmed&search=lucia`);
    await page.getByTestId("user-row").getByRole("link").click();

    await expect(page).toHaveURL(/user=u1/);
    await expect(page.getByTestId("user-alert")).toBeVisible();
    const nav = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(nav).toHaveText(/← Usuarias\s*\/\s*Sin confirmar\s*\/\s*Ficha/);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("Ficha");
    // La lista queda oculta, no desmontada.
    await expect(page.getByTestId("users-table-header")).toBeHidden();

    await nav.getByRole("link", { name: "Sin confirmar" }).click();
    await expect(page).toHaveURL(/\/admin\/users\?(?=.*stage=unconfirmed)(?=.*search=lucia)(?!.*user=)/);
    await expect(page.getByTestId("user-panel")).toHaveCount(0);
    await expect(page.getByTestId("user-row")).toBeVisible();
  });

  test("sin estado: «← Usuarias / Ficha» vuelve con los filtros y Escape también, con el foco en la fila", async ({ page }) => {
    await seedAuthToken(page);
    await mockApi(page, { details: { u1: buildDetail() } });
    await page.goto(`${BASE_URL}/admin/users?search=marta&sort=email&order=asc`);
    const link = page.getByTestId("user-row").getByRole("link");
    await link.click();

    await expect(page.getByTestId("user-detail-breadcrumb")).toHaveText(/← Usuarias\s*\/\s*Ficha/);
    await page.getByTestId("user-detail-back").click();
    await expect(page).toHaveURL(/search=marta/);
    await expect(page).toHaveURL(/sort=email/);
    await expect(page).not.toHaveURL(/user=/);

    await link.click();
    await expect(page.getByTestId("user-panel")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("user-panel")).toHaveCount(0);
    await expect(page).toHaveURL(/search=marta/);
    await expect(link).toBeFocused();
  });

  test("desde «Requieren atención» del Resumen: «← Resumen / Ficha»", async ({ page }) => {
    await seedAuthToken(page);
    const detail = buildDetail({ ...STALLED });
    await mockApi(page, { details: { u1: detail }, attention: [listItem(detail)] });
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await page.getByTestId("attention-row").getByRole("link").click();

    await expect(page).toHaveURL(/\/admin\/dashboard\?user=u1/);
    await expect(page.getByTestId("user-alert")).toHaveAttribute("data-alert-kind", "onboarding_stalled");
    await expect(page.getByTestId("user-detail-breadcrumb")).toHaveText(/← Resumen\s*\/\s*Ficha/);
    await page.getByTestId("user-detail-back").click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await expect(page.getByTestId("attention-row")).toBeVisible();
  });

  test("Tab desde la ficha nunca cae en la lista oculta", async ({ page }) => {
    await seedAuthToken(page);
    await mockApi(page, { details: { u1: buildDetail() } });
    await page.goto(`${BASE_URL}/admin/users`);
    await page.getByTestId("user-row").getByRole("link").click();
    await expect(page.getByTestId("user-alert").or(page.getByTestId("user-no-alerts"))).toBeVisible();
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      const insideHidden = await page.evaluate(() => document.activeElement?.closest("[hidden]") !== null && document.activeElement !== document.body);
      expect(insideHidden).toBe(false);
    }
  });

  test("la carga de la ficha se anuncia como estado", async ({ page }) => {
    await seedAuthToken(page);
    await mockApi(page, { details: { u1: buildDetail() } });
    await page.route(isUserDetail, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return fulfillJson(route, buildDetail());
    });
    await page.goto(`${BASE_URL}/admin/users?user=u1`);
    await expect(page.getByRole("status", { name: "Cargando la ficha" })).toBeVisible();
    await expect(page.getByTestId("user-panel-loading")).toHaveCount(0);
  });

  test("el reintento tras un error no deja datos viejos ni bloques a medias", async ({ page }) => {
    await seedAuthToken(page);
    await mockApi(page, { details: { u1: buildDetail() } });
    let fail = true;
    await page.route(isUserDetail, (route) => (fail ? fulfillJson(route, { message: "x" }, 500) : fulfillJson(route, buildDetail())));
    await page.goto(`${BASE_URL}/admin/users?user=u1`);
    await expect(page.getByTestId("user-panel-error")).toBeVisible();
    fail = false;
    await page.getByTestId("user-panel-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("user-notify")).toBeVisible();
    await expect(page.getByTestId("user-panel-error")).toHaveCount(0);
  });

  test("En riesgo usa un título neutro, no «Requieren atención»", async ({ page }) => {
    await openFicha(page, buildDetail({ subscriptionStatus: "none", stage: "onboarding_completed", lastActivityAt: daysAgo(9), summary: { conversations: 3, cycleReports: 0, plan: null, subscriptionStatus: "none", lastPayment: NO_PAYMENT } }));
    await expect(page.getByTestId("user-alert").getByRole("heading", { name: "Situación de la usuaria" })).toBeVisible();
  });

  test("Escape dentro de un campo o de un diálogo no saca de la ficha", async ({ page }) => {
    await openFicha(page, buildDetail());
    await page.getByTestId("user-notify-body").focus();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("user-panel")).toBeVisible();
    await page.getByTestId("usage-cycle-definition-trigger").focus();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("user-panel")).toBeVisible();
  });
});

test.describe("Ficha — responsive", () => {
  for (const width of [768, 375]) {
    test(`${width}px — sin desborde horizontal`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const longEmail = "una-direccion-de-correo-extremadamente-larga-para-probar@example.com";
      for (const detail of [buildDetail({ ...STALLED, email: longEmail }), buildDetail({ ...PAST_DUE, email: longEmail }), buildDetail({ email: longEmail })]) {
        await openFicha(page, detail);
        await expect(page.getByTestId("user-notify")).toBeVisible();
        await expectNoHorizontalOverflow(page, width);
      }
    });
  }

  test("1440px — Uso a la izquierda y Seguimiento a la derecha", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await openFicha(page, buildDetail({ ...PAST_DUE }));
    const usage = await page.getByTestId("user-usage").boundingBox();
    const contact = await page.getByTestId("user-contact").boundingBox();
    expect((usage?.x ?? 0) + (usage?.width ?? 0)).toBeLessThanOrEqual(contact?.x ?? 0);
    await expectNoHorizontalOverflow(page, 1440);
  });
});
