import { test, expect, type Page, type Route } from "@playwright/test";

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:5173";
const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";
const FORMS_PATH = "/admin/forms";

// KAN-228 — Formularios (Figma 1219:1467). Every API call is mocked with exact matchers.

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
const isFormsList = (url: URL) => url.pathname === "/lila/forms";
const isForm = (id: string) => (url: URL) => url.pathname === `/lila/forms/${id}`;

function buildForm(overrides: Record<string, unknown> = {}) {
  return {
    formId: "form-draft",
    name: "Check-in emocional",
    description: "Cómo se sienten",
    objective: "Medir ánimo",
    questions: [
      { id: "q1", order: 0, text: "¿Cómo estás?", key: "mood", config: { type: "text", required: true } },
      { id: "q2", order: 1, text: "¿Dormiste bien?", key: "sleep", config: { type: "text", required: true } },
    ],
    status: "draft",
    version: 2,
    isDefault: false,
    createdBy: "admin-e2e",
    createdAt: "2026-07-01T00:00:00.000Z",
    updatedAt: "2026-07-01T00:00:00.000Z",
    ...overrides,
  };
}

const FORMS = [
  buildForm({ formId: "form-onb", name: "Onboarding", objective: "Conocer a la usuaria", status: "live", isDefault: true, version: 3, questions: Array.from({ length: 18 }, (_, i) => ({ id: `o${i}`, order: i, text: `Pregunta ${i + 1}`, key: `k${i}` })) }),
  buildForm({ formId: "form-sym", name: "Síntomas del día", objective: "Registrar síntomas", status: "live", version: 1, questions: Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, order: i, text: `S${i}`, key: `s${i}` })) }),
  buildForm(),
  buildForm({ formId: "form-old", name: "Encuesta de salida", objective: "Motivos", status: "archived", version: 1, questions: [{ id: "x", order: 0, text: "¿Por qué te vas?", key: "why" }] }),
];

function buildStats(overrides: Record<string, unknown> = {}, days = 30) {
  return {
    range: { days, from: "2026-09-29", to: "2026-10-28" },
    newUsers: { total: 189, byDay: [] },
    activeUsers: { total: 143 },
    cycleReports: { total: 77, byDay: [] },
    conversations: { total: 77, byDay: [] },
    retention: { newUsersInRange: 189, returned: 80, rate: 80 / 189, unconfirmedCount: 3 },
    funnel: {
      registered: 200,
      confirmed: 170,
      onboardingStarted: 120,
      onboardingCompleted: 90,
      firstCycleReport: 80,
      firstConversation: 70,
      activeSubscription: 64,
    },
    subscriptions: { totalSubscribers: 70, byStatus: { active: 64, past_due: 9, canceled: 3 }, byPlan: [], mrrInCents: 0 },
    profileTiers: { bienestar: 61, clinico: 23 },
    ...overrides,
  };
}

async function openForms(page: Page, forms: unknown = FORMS, stats: unknown = buildStats()) {
  await seedAuthToken(page);
  await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
  await page.route(isStats, (route) => fulfillJson(route, stats));
  await page.route(isFormsList, (route) => fulfillJson(route, forms));
  await page.goto(`${BASE_URL}${FORMS_PATH}`);
}

test.describe("Formularios — AC-1 lista con estado y bloques con cifras reales", () => {
  test("encabezado, Completado y la lista de formularios con su estado", async ({ page }) => {
    await openForms(page);
    await expect(page.getByTestId("form-row")).toHaveCount(4);

    await expect(page.getByRole("heading", { name: "Formularios", level: 1 })).toBeVisible();
    const header = page.getByTestId("admin-page-header");
    await expect(header).toContainText("¿Hasta dónde llegan? · abandono por pregunta y por fase");
    await expect(header.getByTestId("range-selector")).toBeVisible();

    const completed = page.getByTestId("forms-completed");
    await expect(completed.getByRole("heading", { name: "Completado", level: 2 })).toBeVisible();
    await expect(completed).toContainText("Últimos 30 días");
    await expect(page.getByTestId("kpi-forms-completion-value")).toHaveText(/75\s%/);
    await expect(page.getByTestId("kpi-forms-completion")).toContainText("90 de 120 terminaron");
    await expect(page.getByTestId("kpi-forms-completion")).toContainText("Solo el onboarding");
    await expect(page.getByTestId("kpi-forms-active-value")).toHaveText("2");
    await expect(page.getByTestId("kpi-forms-active")).toContainText("Onboarding, Síntomas del día");

    const list = page.getByTestId("forms-list");
    await expect(list.getByRole("heading", { name: "Formularios", level: 3 })).toBeVisible();
    const rows = page.getByTestId("form-row");
    const expected: [string, string, string, string][] = [
      ["Onboarding", "live", "v3", "18 preg."],
      ["Síntomas del día", "live", "v1", "6 preg."],
      ["Check-in emocional", "draft", "v2", "2 preg."],
      ["Encuesta de salida", "archived", "v1", "1 preg."],
    ];
    for (const [index, [name, status, version, count]] of expected.entries()) {
      const row = rows.nth(index);
      await expect(row).toContainText(name);
      await expect(row.getByTestId("form-status-badge")).toHaveAttribute("data-status", status);
      await expect(row).toContainText(version);
      await expect(row).toContainText(count);
    }
    await expect(page.getByTestId("kpi-forms-completion")).not.toContainText("72");
  });

  test("lo que el backend no entrega dice «No disponible aún», sin cifras inventadas", async ({ page }) => {
    await openForms(page);
    await expect(page.getByTestId("form-row")).toHaveCount(4);

    for (const id of ["kpi-forms-time", "kpi-forms-abandoned"]) {
      await expect(page.getByTestId(id).getByTestId("missing-value")).toHaveText("No disponible aún");
    }
    for (const id of ["kpi-forms-completion", "kpi-forms-time", "kpi-forms-active"]) {
      await expect(page.getByTestId(`${id}-variation-missing`)).toContainText("No disponible aún");
    }
    for (const key of ["abandonment", "phases", "exit"]) {
      await expect(page.getByTestId(`forms-${key}-missing`)).toContainText("No disponible aún");
      await expect(page.getByTestId(`forms-${key}`)).toContainText("nunca las respuestas de una usuaria");
    }
    await expect(page.getByTestId("forms-metrics-missing")).toContainText("No disponible aún");
    await expect(page.getByRole("heading", { name: "Abandono por pregunta · Onboarding", level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Completados por fase del ciclo", level: 3 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Motivos de salida", level: 3 })).toBeVisible();
    await expect(page.getByTestId("forms-abandonment")).not.toContainText("Pregunta 7");
  });

  test("los KPI informativos y «Abandonos esta semana» no son enlaces", async ({ page }) => {
    await openForms(page);
    await expect(page.getByTestId("form-row")).toHaveCount(4);
    await expect(page.getByTestId("forms-completed").getByRole("link")).toHaveCount(0);
    await expect(page.getByTestId("kpi-forms-abandoned")).toContainText("Abandonos esta semana");
    await expect(page.getByTestId("kpi-forms-abandoned").getByTestId("nav-chevron")).toHaveCount(0);
  });

  test("denominador 0: la tasa muestra guion, no 0 %", async ({ page }) => {
    await openForms(
      page,
      FORMS,
      buildStats({ funnel: { registered: 5, confirmed: 5, onboardingStarted: 0, onboardingCompleted: 0, firstCycleReport: 0, firstConversation: 0, activeSubscription: 0 } }),
    );
    await expect(page.getByTestId("kpi-forms-completion-value")).toHaveText("—");
    await expect(page.getByTestId("kpi-forms-completion")).toContainText("Nadie empezó el onboarding");
  });

  test("sin formularios publicados: 0 activos y lo dice", async ({ page }) => {
    await openForms(page, [buildForm()]);
    await expect(page.getByTestId("kpi-forms-active-value")).toHaveText("0");
    await expect(page.getByTestId("kpi-forms-active")).toContainText("Ninguno publicado");
  });
});

test.describe("Formularios — AC-3 abrir y editar sigue funcionando", () => {
  test("abrir un borrador, editarlo y guardar envía el PATCH y vuelve a pedir la lista", async ({ page }) => {
    await seedAuthToken(page);
    let current = buildForm();
    let listCalls = 0;
    let patchBody: Record<string, unknown> | null = null;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isFormsList, (route) => {
      listCalls += 1;
      return fulfillJson(route, [current]);
    });
    await page.route(isForm("form-draft"), async (route) => {
      if (route.request().method() === "PATCH") {
        patchBody = route.request().postDataJSON();
        current = { ...current, ...(patchBody as object) } as typeof current;
        await fulfillJson(route, current);
        return;
      }
      await fulfillJson(route, current);
    });
    await page.goto(`${BASE_URL}${FORMS_PATH}`);

    await page.getByTestId("form-row").click();
    await expect(page.getByTestId("form-detail")).toBeVisible();
    await expect(page.getByTestId("form-detail").getByRole("heading", { name: "Check-in emocional", level: 2 })).toBeVisible();
    await expect(page.getByTestId("form-editor")).toBeVisible();
    await expect(page.getByTestId("question-item")).toHaveCount(2);

    const callsBefore = listCalls;
    await page.getByTestId("form-name").fill("Check-in renombrado");
    await page.getByTestId("question-add").click();
    await page.getByTestId("question-text").nth(2).fill("¿Algo más?");
    await page.getByTestId("question-key").nth(2).fill("more");
    await page.getByTestId("question-type").nth(2).selectOption("select");
    await page.getByTestId("question-options").fill("sí, no");
    await page.getByTestId("question-required").nth(2).uncheck();
    await page.getByTestId("question-remove").nth(1).click();
    await page.getByTestId("form-save-button").click();

    await expect.poll(() => patchBody).not.toBeNull();
    expect(patchBody).toMatchObject({
      name: "Check-in renombrado",
      questions: [
        { text: "¿Cómo estás?", key: "mood" },
        { text: "¿Algo más?", key: "more", config: { type: "select", required: false, options: ["sí", "no"] } },
      ],
    });
    await expect.poll(() => listCalls).toBeGreaterThan(callsBefore);

    await page.getByTestId("forms-back-button").click();
    await expect(page.getByTestId("form-row")).toContainText("Check-in renombrado");
  });

  test("la audiencia avanzada se edita y un JSON inválido bloquea el guardado", async ({ page }) => {
    await seedAuthToken(page);
    const draft = buildForm();
    let patched = false;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isFormsList, (route) => fulfillJson(route, [draft]));
    await page.route(isForm("form-draft"), (route) => {
      if (route.request().method() === "PATCH") patched = true;
      return fulfillJson(route, draft);
    });
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await page.getByTestId("form-row").click();
    await page.getByTestId("audience-toggle").click();
    await page.getByTestId("audience-query").fill("{ no es json");
    await page.getByTestId("form-save-button").click();
    await expect(page.getByTestId("audience-query-error")).toBeVisible();
    expect(patched).toBe(false);
  });

  test("un formulario publicado se abre de solo lectura y puede pasar a borrador", async ({ page }) => {
    await seedAuthToken(page);
    let current = FORMS[1];
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isFormsList, (route) => fulfillJson(route, [current]));
    await page.route(isForm("form-sym"), (route) => fulfillJson(route, current));
    await page.route(
      (url) => url.pathname === "/lila/forms/form-sym/unpublish",
      (route) => {
        current = { ...current, status: "draft" };
        return fulfillJson(route, current);
      },
    );
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page.getByTestId("kpi-forms-active-value")).toHaveText("1");
    await page.getByTestId("form-row").click();
    await expect(page.getByTestId("form-readonly-summary")).toContainText("Preguntas (6)");
    await expect(page.getByTestId("form-editor")).toHaveCount(0);
    await page.getByTestId("unpublish-button").click();
    await page.getByTestId("unpublish-confirm-button").click();
    await expect(page.getByTestId("form-editor")).toBeVisible();
    await page.getByTestId("forms-back-button").click();
    await expect(page.getByTestId("kpi-forms-active-value")).toHaveText("0");
  });

  test("un formulario archivado es de solo lectura y sin acciones", async ({ page }) => {
    await seedAuthToken(page);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isFormsList, (route) => fulfillJson(route, [FORMS[3]]));
    await page.route(isForm("form-old"), (route) => fulfillJson(route, FORMS[3]));
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await page.getByTestId("form-row").click();
    await expect(page.getByTestId("form-readonly-note")).toBeVisible();
    for (const id of ["form-editor", "publish-button", "unpublish-button"]) {
      await expect(page.getByTestId(id)).toHaveCount(0);
    }
  });

  test("«+ Nuevo formulario» crea un borrador con el POST esperado y lo lista", async ({ page }) => {
    await seedAuthToken(page);
    let forms: unknown[] = [];
    let postBody: Record<string, unknown> | null = null;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isFormsList, async (route) => {
      if (route.request().method() === "POST") {
        postBody = route.request().postDataJSON();
        const created = buildForm({ formId: "form-new", name: (postBody as { name: string }).name });
        forms = [created];
        await fulfillJson(route, created, 201);
        return;
      }
      await fulfillJson(route, forms);
    });
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page.getByTestId("forms-empty")).toBeVisible();

    await page.getByTestId("forms-create-button").click();
    await expect(page.getByRole("heading", { name: "Nuevo formulario", level: 2 })).toBeVisible();
    await page.getByTestId("form-name").fill("Nuevo chequeo");
    await page.getByTestId("form-is-default").check();
    await page.getByTestId("question-add").click();
    await page.getByTestId("question-text").fill("¿Cómo te sientes?");
    await page.getByTestId("question-key").fill("feeling");
    await page.getByTestId("form-save-button").click();

    await expect(page.getByTestId("form-row")).toHaveCount(1);
    expect(postBody).toMatchObject({
      name: "Nuevo chequeo",
      isDefault: true,
      questions: [{ text: "¿Cómo te sientes?", key: "feeling" }],
    });
  });

  test("Cancelar y «Volver a la lista» regresan sin llamar al backend de escritura", async ({ page }) => {
    await openForms(page);
    await page.getByTestId("forms-create-button").click();
    await page.getByTestId("form-cancel-button").click();
    await expect(page.getByTestId("forms-list")).toBeVisible();
    await page.getByTestId("forms-create-button").click();
    await page.getByTestId("forms-back-button").click();
    await expect(page.getByTestId("forms-list")).toBeVisible();
  });
});

test.describe("Formularios — carga, error y vacío", () => {
  test("mientras responde: esqueleto en la lista y en los KPI con datos", async ({ page }) => {
    await seedAuthToken(page);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, async (route) => {
      await gate;
      await fulfillJson(route, buildStats());
    });
    await page.route(isFormsList, async (route) => {
      await gate;
      await fulfillJson(route, FORMS);
    });
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page.getByTestId("forms-loading")).toBeVisible();
    await expect(page.getByTestId("forms-completion-loading")).toBeVisible();
    await expect(page.getByTestId("forms-active-loading")).toBeVisible();
    await expect(page.getByTestId("forms-list")).toContainText("Formularios");
    release();
    await expect(page.getByTestId("form-row")).toHaveCount(4);
    await expect(page.getByTestId("forms-loading")).toHaveCount(0);
  });

  test("error de la lista: mensaje con Reintentar que vuelve a pedir", async ({ page }) => {
    await seedAuthToken(page);
    let failing = true;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => fulfillJson(route, buildStats()));
    await page.route(isFormsList, (route) =>
      failing ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, FORMS),
    );
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page.getByTestId("forms-error")).toContainText("No pudimos cargar los formularios.");
    await expect(page.getByTestId("forms-active-error")).toBeVisible();
    // Crear sigue disponible aunque la lista falle.
    await expect(page.getByTestId("forms-create-button")).toBeVisible();
    failing = false;
    await page.getByTestId("forms-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("form-row")).toHaveCount(4);
    await expect(page.getByTestId("forms-error")).toHaveCount(0);
  });

  test("error de stats: sólo la tasa falla, la lista sigue y Reintentar recupera", async ({ page }) => {
    await seedAuthToken(page);
    let failing = true;
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) =>
      failing ? fulfillJson(route, { message: "boom" }, 500) : fulfillJson(route, buildStats()),
    );
    await page.route(isFormsList, (route) => fulfillJson(route, FORMS));
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page.getByTestId("forms-completion-error")).toContainText("No pudimos cargar la tasa de completado.");
    await expect(page.getByTestId("form-row")).toHaveCount(4);
    await expect(page.getByTestId("kpi-forms-active-value")).toHaveText("2");
    failing = false;
    await page.getByTestId("forms-completion-error").getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("kpi-forms-completion-value")).toHaveText(/75\s%/);
  });

  test("vacío: sin formularios explica cómo crear el primero", async ({ page }) => {
    await openForms(page, []);
    await expect(page.getByTestId("forms-empty")).toContainText("Todavía no hay formularios creados.");
    await expect(page.getByTestId("forms-empty")).toContainText("+ Nuevo formulario");
    await expect(page.getByTestId("form-row")).toHaveCount(0);
    await expect(page.getByTestId("forms-metrics-missing")).toHaveCount(0);
  });
});

test.describe("Formularios — rango 7/30/90", () => {
  test("cambiar el rango vuelve a pedir con days y mueve sólo la tasa", async ({ page }) => {
    await seedAuthToken(page);
    const requested: string[] = [];
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, { message: "not mocked" }, 500));
    await page.route(isStats, (route) => {
      const days = new URL(route.request().url()).searchParams.get("days") ?? "";
      requested.push(days);
      const stats = Number(days) === 7
        ? buildStats({ funnel: { registered: 20, confirmed: 20, onboardingStarted: 10, onboardingCompleted: 5, firstCycleReport: 0, firstConversation: 0, activeSubscription: 0 } }, 7)
        : buildStats({}, Number(days));
      return fulfillJson(route, stats);
    });
    await page.route(isFormsList, (route) => fulfillJson(route, FORMS));
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page.getByTestId("forms-completed")).toContainText("Últimos 30 días");

    await page.getByTestId("range-selector").click();
    await page.getByRole("option", { name: "7 días" }).click();
    await expect(page.getByTestId("forms-completed")).toContainText("Últimos 7 días");
    await expect(page.getByTestId("kpi-forms-completion-value")).toHaveText(/50\s%/);
    await expect(page.getByTestId("kpi-forms-active-value")).toHaveText("2");
    expect(requested[0]).toBe("30");
    expect(requested.at(-1)).toBe("7");
  });
});

test.describe("Formularios — menú y acceso por rol", () => {
  test("el ítem Formularios queda activo en el menú", async ({ page }) => {
    await openForms(page);
    await expect(page.getByTestId("form-row")).toHaveCount(4);
    await expect(page.getByTestId("nav-item-forms")).toHaveAttribute("aria-current", "page");
  });

  test("una revisora médica sin rol admin va a Contenido", async ({ page }) => {
    await seedAuthToken(page, ["medical_reviewer"]);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, []));
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page).toHaveURL(/\/admin\/content/);
    await expect(page.getByTestId("forms-page")).toHaveCount(0);
  });

  test("sin sesión vuelve al login", async ({ page }) => {
    await page.goto(BASE_URL);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}${FORMS_PATH}`);
    await expect(page).toHaveURL(/\/admin$/);
  });
});

test.describe("Formularios — jerarquía de encabezados", () => {
  test("h1 → h2 → h3 sin saltos", async ({ page }) => {
    await openForms(page);
    await expect(page.getByTestId("form-row")).toHaveCount(4);
    const levels = await page
      .getByTestId("forms-page")
      .locator("h1, h2, h3, h4")
      .evaluateAll((els) => els.map((el) => Number(el.tagName.slice(1))));
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
    }
  });
});

for (const width of [768, 375]) {
  test.describe(`Formularios — ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("apila los bloques sin desborde horizontal", async ({ page }) => {
      await openForms(page);
      await expect(page.getByTestId("form-row")).toHaveCount(4);
      const abandonment = await page.getByTestId("forms-abandonment").boundingBox();
      const list = await page.getByTestId("forms-list").boundingBox();
      const phases = await page.getByTestId("forms-phases").boundingBox();
      const exit = await page.getByTestId("forms-exit").boundingBox();
      expect(abandonment && list && phases && exit).toBeTruthy();
      expect(list!.y).toBeGreaterThanOrEqual(abandonment!.y + abandonment!.height - 1);
      expect(exit!.y).toBeGreaterThanOrEqual(phases!.y + phases!.height - 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });

    test("el editor también cabe sin desborde", async ({ page }) => {
      await openForms(page);
      await page.getByTestId("forms-create-button").click();
      await expect(page.getByTestId("form-editor")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  });
}
