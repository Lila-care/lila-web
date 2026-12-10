import { test, expect, type Page, type Route } from "@playwright/test";
import {
  ADMIN_ROLES,
  API_URL,
  BASE_URL,
  LEARN_API,
  REVIEWER_ROLES,
  buildArticle,
  fulfillJson,
  seedSession,
} from "./support/learnMocks";

const CONTENT_PATH = "/admin/content";
const UNAVAILABLE = "No disponible aún";

// KAN-230 — Artículos de Aprende (Figma 1220:1358). Every call to ms-lila is mocked with exact
// matchers (path + method); anything not mocked answers 500 so a stray request fails loudly.

const isArticlesList = (url: URL) => url.pathname === "/admin/learn/articles";
const articlePath = (id: string) => `/admin/learn/articles/${id}`;
const isArticle = (id: string) => (url: URL) => url.pathname === articlePath(id);
const isTransition = (id: string, action: string) => (url: URL) =>
  url.pathname === `${articlePath(id)}/${action}`;

const ID_DRAFT = "7f0c3a52-1d5e-4b8a-9c11-2f6f0e7a0001";
const ID_REVIEW = "7f0c3a52-1d5e-4b8a-9c11-2f6f0e7a0002";
const ID_LIVE = "7f0c3a52-1d5e-4b8a-9c11-2f6f0e7a0003";

const SNAPSHOT = {
  title: "Cólicos: qué es normal y qué no",
  summary: "",
  body: [],
  sources: [],
  readingMinutes: 2,
  phase: "MENSTRUATION" as const,
  order: 1,
  version: 2,
  reviewedAt: "2026-09-10T10:00:00.000Z",
  publishedAt: "2026-09-11T10:00:00.000Z",
};

const ARTICLES = [
  buildArticle({ articleId: ID_DRAFT }),
  buildArticle({
    articleId: ID_REVIEW,
    slug: "ovulacion-senales",
    title: "Ovulación: señales del cuerpo",
    phase: "OVULATION",
    status: "IN_REVIEW",
    version: 3,
    published: { ...SNAPSHOT, phase: "OVULATION" },
  }),
  buildArticle({
    articleId: ID_LIVE,
    slug: "colicos-normal",
    title: "Cólicos: qué es normal y qué no",
    phase: "MENSTRUATION",
    status: "PUBLISHED",
    version: 2,
    published: SNAPSHOT,
  }),
];

async function mockAll(page: Page, list: unknown = ARTICLES) {
  await page.route(`${API_URL}/**`, (route) =>
    fulfillJson(route, { message: "not mocked" }, 500),
  );
  await page.route(isArticlesList, (route) => fulfillJson(route, list));
}

async function openContent(page: Page, roles = ADMIN_ROLES, list: unknown = ARTICLES) {
  await seedSession(page, roles);
  await mockAll(page, list);
  await page.goto(`${BASE_URL}${CONTENT_PATH}`);
}

async function noHorizontalOverflow(page: Page, width: number) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(width);
}

test.describe("Artículos — AC-1: lista con estado y bloques", () => {
  test("encabezado, lista real con estado y los bloques de lectura sin cifras inventadas", async ({
    page,
  }) => {
    await openContent(page);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Artículos de Aprende",
    );
    await expect(page.getByTestId("admin-page-header")).toContainText(
      "¿Qué contenido funciona y trae de vuelta a las usuarias?",
    );
    await expect(page.getByRole("heading", { level: 2, name: "Lectura" })).toBeVisible();

    const rows = page.getByTestId("content-article-row");
    await expect(rows).toHaveCount(3);
    // The order is the BE's.
    await expect(rows.nth(0)).toContainText("Tu energía en la fase lútea");
    await expect(rows.nth(1)).toContainText("Ovulación: señales del cuerpo");
    await expect(rows.nth(2)).toContainText("Cólicos: qué es normal y qué no");
    await expect(rows.nth(0)).toContainText("Fase lútea");
    await expect(rows.nth(0)).toContainText("fase-lutea-energia");
    await expect(rows.nth(1)).toContainText("v3");
    await expect(rows.nth(1)).toContainText("Fase ovulatoria");
    await expect(rows.nth(1).getByTestId("content-status-badge")).toHaveAttribute(
      "data-status",
      "IN_REVIEW",
    );
    await expect(rows.nth(1).getByTestId("content-status-badge")).toHaveText("En revisión");
    await expect(rows.nth(1).getByTestId("article-published-version")).toHaveText("Publicada v2");
    await expect(rows.nth(0)).toContainText("Sin publicar");
    await expect(rows.nth(2).getByTestId("content-status-badge")).toHaveAttribute(
      "data-status",
      "PUBLISHED",
    );

    // Real counts only: 3 articles, 1 published.
    await expect(page.getByTestId("content-list")).toContainText(
      "3 artículos, 1 publicados · Toca uno para abrirlo y editarlo",
    );
  });

  test("las 4 cifras de Lectura y «Lectura por categoría» dicen «No disponible aún» y no inventan datos", async ({
    page,
  }) => {
    await openContent(page);

    for (const key of ["readers", "per-reader", "completed", "returned"]) {
      const kpi = page.getByTestId(`kpi-content-${key}`);
      await expect(kpi).toBeVisible();
      await expect(page.getByTestId(`kpi-content-${key}-value`)).toHaveText(UNAVAILABLE);
      // Informative: no link, no button besides the ⓘ, a default cursor.
      await expect(kpi.locator("a")).toHaveCount(0);
      expect(await kpi.evaluate((el) => getComputedStyle(el).cursor)).toBe("default");
      // The ⓘ explains the metric and says why there is no figure yet.
      await kpi.getByRole("button", { name: /^¿Qué es / }).hover();
      await expect(page.getByTestId(`kpi-content-${key}-definition`)).toContainText(
        "El backend todavía no",
      );
    }
    await expect(page.getByTestId("kpi-content-readers")).toContainText("Lectoras únicas");
    await expect(page.getByTestId("kpi-content-per-reader")).toContainText("Artículos por lectora");
    await expect(page.getByTestId("kpi-content-completed")).toContainText("Lectura completa");
    await expect(page.getByTestId("kpi-content-returned")).toContainText(
      "Volvieron después de leer",
    );

    const category = page.getByTestId("content-category");
    await expect(category.getByRole("heading", { level: 3, name: "Lectura por categoría" })).toBeVisible();
    await expect(page.getByTestId("content-category-missing")).toContainText(UNAVAILABLE);
    // One line at the foot of the list, not one per row.
    await expect(page.getByTestId("content-metrics-missing")).toHaveCount(1);
    await expect(page.getByTestId("content-metrics-missing")).toContainText(UNAVAILABLE);
    await expect(page.getByTestId("content-list")).not.toContainText("lectoras ·");
    await expect(page.getByTestId("content-list")).not.toContainText("1º");
  });

  test("el rango 7/30/90 no se dibuja: no mueve ningún dato real", async ({ page }) => {
    await openContent(page);
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
    await expect(page.getByTestId("range-selector")).toHaveCount(0);
  });

  test("cada fila es UN solo enlace a su editor", async ({ page }) => {
    await openContent(page);
    const row = page.getByTestId("content-article-row").nth(1);
    expect(await row.evaluate((el) => el.tagName)).toBe("A");
    await expect(row).toHaveAttribute("href", `${CONTENT_PATH}/${ID_REVIEW}`);
    await expect(row.locator("a, button")).toHaveCount(0);
    await expect(page.locator(`a[data-testid="content-article-row"]`)).toHaveCount(3);
  });

  test("filtrar por estado pide ?status= exacto al BE", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, {}, 500));
    const requested: (string | null)[] = [];
    await page.route(isArticlesList, (route) => {
      expect(route.request().method()).toBe("GET");
      requested.push(new URL(route.request().url()).searchParams.get("status"));
      return fulfillJson(route, ARTICLES);
    });
    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
    await page.getByTestId("content-status-filter").selectOption("IN_REVIEW");
    await expect.poll(() => requested.at(-1)).toBe("IN_REVIEW");
    expect(requested[0]).toBeNull();
    await expect(page.getByTestId("content-list")).toContainText(
      "artículos · Toca uno para abrirlo y editarlo",
    );
  });
});

test.describe("Artículos — estados", () => {
  test("carga: esqueleto en la lista y los bloques de lectura ya visibles", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, {}, 500));
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isArticlesList, async (route) => {
      await gate;
      await fulfillJson(route, ARTICLES);
    });
    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    await expect(page.getByTestId("content-loading")).toBeVisible();
    await expect(page.getByTestId("content-reading")).toBeVisible();
    await expect(page.getByTestId("content-article-row")).toHaveCount(0);
    release();
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
    await expect(page.getByTestId("content-loading")).toHaveCount(0);
  });

  test("error con Reintentar, y crear sigue disponible", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await page.route(`${API_URL}/**`, (route) => fulfillJson(route, {}, 500));
    // A flag, not a call counter: StrictMode fires the first fetch twice in dev.
    let failing = true;
    await page.route(isArticlesList, (route) =>
      failing
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, ARTICLES),
    );
    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    const error = page.getByTestId("content-error");
    await expect(error).toContainText("No pudimos cargar los artículos.");
    await expect(page.getByTestId("content-new-article")).toBeVisible();
    failing = false;
    await error.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
    await expect(page.getByTestId("content-error")).toHaveCount(0);
  });

  test("vacío del admin: explica cómo crear y conserva los dos botones de crear", async ({ page }) => {
    await openContent(page, ADMIN_ROLES, []);
    const empty = page.getByTestId("content-empty");
    await expect(empty).toContainText("Todavía no hay artículos.");
    await expect(empty).toContainText("Creá uno a mano o generá un borrador con IA.");
    await expect(page.getByTestId("content-new-article")).toBeVisible();
    await expect(page.getByTestId("content-generate-draft")).toBeVisible();
    await expect(page.getByTestId("content-article-row")).toHaveCount(0);
    await expect(page.getByTestId("content-metrics-missing")).toHaveCount(0);
  });

  test("jerarquía h1 → h2 → h3 sin saltos, también en Banners de fase", async ({ page }) => {
    await openContent(page);
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
    const levels = () =>
      page
        .getByTestId("content-page")
        .locator("h1, h2, h3, h4")
        .evaluateAll((els) => els.map((el) => Number(el.tagName.slice(1))));
    const articles = await levels();
    expect(articles[0]).toBe(1);
    for (let i = 1; i < articles.length; i += 1) {
      expect(articles[i] - articles[i - 1]).toBeLessThanOrEqual(1);
    }

    await page.route(`${LEARN_API}/phase-banners`, (route) => fulfillJson(route, []));
    await page.getByTestId("content-tab-banners").click();
    await expect(page.getByTestId("banner-LUTEAL")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Banners de fase" })).toBeVisible();
    const banners = await levels();
    expect(banners[0]).toBe(1);
    for (let i = 1; i < banners.length; i += 1) {
      expect(banners[i] - banners[i - 1]).toBeLessThanOrEqual(1);
    }
  });
});

test.describe("Artículos — AC-2: abrir, editar, estados y crear", () => {
  test("abrir una fila lleva al editor y conserva guardar, enviar a revisión y archivar", async ({ page }) => {
    await openContent(page);
    await page.route(isArticle(ID_DRAFT), (route) => fulfillJson(route, ARTICLES[0]));

    await page.getByTestId("content-article-row").first().click();
    await page.waitForURL(`${BASE_URL}${CONTENT_PATH}/${ID_DRAFT}`);
    await expect(page.getByTestId("article-heading")).toHaveText("Tu energía en la fase lútea");
    await expect(page.getByTestId("article-editor")).toBeVisible();
    await expect(page.getByTestId("article-save")).toBeVisible();
    await expect(page.getByTestId("article-submit")).toBeVisible();
    await expect(page.getByTestId("article-archive")).toBeVisible();
    await expect(page.getByTestId("article-mode-preview")).toBeVisible();
    await expect(page.getByRole("link", { name: "Artículos de Aprende" }).first()).toBeVisible();
  });

  test("editar el título manda un PATCH con sólo lo que cambió, y volver a la lista", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await mockAll(page);
    const bodies: unknown[] = [];
    await page.route(isArticle(ID_DRAFT), (route) => {
      if (route.request().method() === "PATCH") {
        bodies.push(route.request().postDataJSON());
        return fulfillJson(route, { ...ARTICLES[0], title: "Nuevo título", version: 2 });
      }
      return fulfillJson(route, ARTICLES[0]);
    });
    await page.goto(`${BASE_URL}${CONTENT_PATH}/${ID_DRAFT}`);
    await page.getByTestId("article-title-input").fill("Nuevo título");
    await page.getByTestId("article-save").click();
    await expect(page.getByTestId("article-version")).toHaveText("v2");
    expect(bodies).toEqual([{ title: "Nuevo título" }]);

    await page.getByRole("link", { name: "Artículos de Aprende" }).first().click();
    await expect(page).toHaveURL(`${BASE_URL}${CONTENT_PATH}`);
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
  });

  test("un guardado que falla muestra el error (saveError) y no pierde el borrador", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await mockAll(page);
    await page.route(isArticle(ID_DRAFT), (route) =>
      route.request().method() === "PATCH"
        ? fulfillJson(route, { code: "SLUG_TAKEN", message: "taken" }, 409)
        : fulfillJson(route, ARTICLES[0]),
    );
    await page.goto(`${BASE_URL}${CONTENT_PATH}/${ID_DRAFT}`);
    await page.getByTestId("article-title-input").fill("Otro título");
    await page.getByTestId("article-save").click();
    await expect(page.getByTestId("content-mutation-error")).toContainText(
      "Ya existe un artículo con ese slug. Elegí otro.",
    );
    await expect(page.getByTestId("article-title-input")).toHaveValue("Otro título");
  });

  test("estados: enviar a revisión, publicar y archivar llaman a su POST sin cuerpo", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await mockAll(page);
    const calls: string[] = [];
    let current = ARTICLES[0];
    await page.route(isArticle(ID_DRAFT), (route) => fulfillJson(route, current));
    const transition = (action: string, next: () => typeof current) =>
      page.route(isTransition(ID_DRAFT, action), (route: Route) => {
        const request = route.request();
        calls.push(`${request.method()} ${action} ${request.postData() ?? "∅"}`);
        current = next();
        return fulfillJson(route, current);
      });
    await transition("submit", () => ({ ...current, status: "IN_REVIEW" }));
    await transition("publish", () => ({ ...current, status: "PUBLISHED" }));
    await transition("archive", () => ({
      ...current,
      status: "ARCHIVED",
      archivedAt: "2026-09-22T10:00:00.000Z",
    }));

    await page.goto(`${BASE_URL}${CONTENT_PATH}/${ID_DRAFT}`);
    await page.getByTestId("article-submit").click();
    await expect(page.getByTestId("content-status-badge")).toHaveAttribute("data-status", "IN_REVIEW");
    await expect(page.getByTestId("article-publish")).toHaveCount(0);

    // Archive asks for confirmation first.
    await page.getByTestId("article-archive").click();
    await expect(page.getByTestId("article-archive-confirm")).toBeVisible();
    expect(calls).toEqual(["POST submit ∅"]);
    await page.getByTestId("article-archive-confirm-button").click();
    await expect(page.getByTestId("content-status-badge")).toHaveAttribute("data-status", "ARCHIVED");
    expect(calls).toEqual(["POST submit ∅", "POST archive ∅"]);
    await expect(page.getByTestId("article-archive")).toHaveCount(0);
  });

  test("nuevo artículo: el POST lleva exactamente slug, fase y título, y abre el editor", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await mockAll(page, []);
    const created = buildArticle({ summary: "", body: [], sources: [] });
    const bodies: unknown[] = [];
    await page.route(isArticlesList, (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      bodies.push(route.request().postDataJSON());
      return fulfillJson(route, created, 201);
    });
    await page.route(isArticle(created.articleId), (route) => fulfillJson(route, created));

    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    await page.getByTestId("content-new-article").click();
    // The create buttons step aside while the form is open.
    await expect(page.getByTestId("content-new-article")).toHaveCount(0);
    await page.getByTestId("new-article-title").fill("Síntomas del ciclo");
    await page.getByTestId("new-article-submit").click();
    await page.waitForURL(`${BASE_URL}${CONTENT_PATH}/${created.articleId}`);
    await expect(page.getByTestId("article-editor")).toBeVisible();
    expect(bodies).toEqual([
      { slug: "sintomas-del-ciclo", phase: "MENSTRUATION", title: "Síntomas del ciclo" },
    ]);
  });

  test("generar borrador con IA: el POST lleva fase, título y brief, y abre el editor", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await mockAll(page, []);
    const draft = buildArticle({ origin: "ai_draft" });
    const calls: string[] = [];
    await page.route(`${LEARN_API}/articles/draft`, (route) => {
      calls.push(`${route.request().method()} ${route.request().postData()}`);
      return fulfillJson(route, draft, 201);
    });
    await page.route(isArticle(draft.articleId), (route) => fulfillJson(route, draft));

    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    await page.getByTestId("content-generate-draft").click();
    await page.getByTestId("draft-title").fill("Antojos");
    await page.getByLabel("Fase").last().selectOption("LUTEAL");
    await page.getByTestId("draft-brief").fill("Por qué aparecen");
    await page.getByTestId("generate-draft-submit").click();
    await page.waitForURL(`${BASE_URL}${CONTENT_PATH}/${draft.articleId}`);
    expect(calls).toEqual([
      `POST ${JSON.stringify({ phase: "LUTEAL", title: "Antojos", brief: "Por qué aparecen" })}`,
    ]);
    await expect(page.getByText("Borrador generado con IA")).toBeVisible();
  });

  test("un artículo inexistente muestra su vacío con la ruta de vuelta", async ({ page }) => {
    await seedSession(page, ADMIN_ROLES);
    await mockAll(page);
    await page.route(isArticle("nope"), (route) =>
      fulfillJson(route, { message: "not found" }, 404),
    );
    await page.goto(`${BASE_URL}${CONTENT_PATH}/nope`);
    await expect(page.getByTestId("article-error")).toContainText("No encontramos este contenido.");
    await expect(page.getByRole("link", { name: "Artículos de Aprende" }).first()).toBeVisible();
  });
});

test.describe("Artículos — revisora médica (conjunto reducido)", () => {
  test("ve la lista filtrada a pendientes, sin crear, y entra a revisar sin controles de edición", async ({ page }) => {
    await seedSession(page, REVIEWER_ROLES);
    await mockAll(page, []);
    const inReview = ARTICLES[1];
    const requested: (string | null)[] = [];
    await page.route(isArticlesList, (route) => {
      requested.push(new URL(route.request().url()).searchParams.get("status"));
      return fulfillJson(route, [inReview]);
    });
    await page.route(isArticle(ID_REVIEW), (route) => fulfillJson(route, inReview));
    const reviews: unknown[] = [];
    await page.route(isTransition(ID_REVIEW, "review"), (route) => {
      expect(route.request().method()).toBe("POST");
      reviews.push(route.request().postDataJSON());
      return fulfillJson(route, { ...inReview, status: "CHANGES_REQUESTED" });
    });

    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    await expect(page.getByTestId("content-article-row")).toHaveCount(1);
    expect(requested[0]).toBe("IN_REVIEW");
    await expect(page.getByTestId("content-status-filter")).toHaveValue("IN_REVIEW");
    await expect(page.getByTestId("content-new-article")).toHaveCount(0);
    await expect(page.getByTestId("content-generate-draft")).toHaveCount(0);

    await page.getByTestId("content-article-row").click();
    await page.waitForURL(`${BASE_URL}${CONTENT_PATH}/${ID_REVIEW}`);
    await expect(page.getByTestId("article-review-panel")).toBeVisible();
    for (const hidden of ["article-editor", "article-mode-edit", "article-save", "article-submit", "article-publish", "article-archive"]) {
      await expect(page.getByTestId(hidden)).toHaveCount(0);
    }

    await page.getByTestId("article-request-changes").click();
    await expect(page.getByTestId("article-review-notes-error")).toBeVisible();
    expect(reviews).toEqual([]);
    await page.getByTestId("article-review-notes").fill("Falta una fuente en español.");
    await page.getByTestId("article-request-changes").click();
    await expect(page.getByTestId("content-status-badge")).toHaveAttribute("data-status", "CHANGES_REQUESTED");
    expect(reviews).toEqual([
      { decision: "request_changes", notes: "Falta una fuente en español." },
    ]);
  });

  test("vacío de la revisora: dice que no hay pendientes y no ofrece crear", async ({ page }) => {
    await openContent(page, REVIEWER_ROLES, []);
    await expect(page.getByTestId("content-empty")).toContainText(
      "No hay artículos pendientes de revisión.",
    );
    await expect(page.getByTestId("content-empty")).not.toContainText("Creá uno");
    await expect(page.getByTestId("content-new-article")).toHaveCount(0);
  });

  test("el ítem del menú queda activo y sin sesión vuelve al login", async ({ page }) => {
    await openContent(page);
    await expect(page.getByTestId("content-article-row")).toHaveCount(3);
    await expect(page.getByTestId("nav-item-content")).toHaveAttribute("aria-current", "page");

    await page.evaluate(() => localStorage.clear());
    await page.goto(`${BASE_URL}${CONTENT_PATH}`);
    await expect(page).toHaveURL(/\/admin$/);
  });
});

for (const width of [768, 375]) {
  test.describe(`Artículos — ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("apila lectura, lista y categoría sin desborde horizontal", async ({ page }) => {
      await openContent(page);
      await expect(page.getByTestId("content-article-row")).toHaveCount(3);
      const list = await page.getByTestId("content-list").boundingBox();
      const category = await page.getByTestId("content-category").boundingBox();
      expect(list && category).toBeTruthy();
      expect(category!.y).toBeGreaterThanOrEqual(list!.y + list!.height - 1);
      await noHorizontalOverflow(page, width);
    });

    test("con el formulario de crear abierto y en Banners de fase tampoco hay desborde", async ({ page }) => {
      await openContent(page);
      await page.getByTestId("content-generate-draft").click();
      await expect(page.getByTestId("draft-title")).toBeVisible();
      await noHorizontalOverflow(page, width);
      await page.route(`${LEARN_API}/phase-banners`, (route) => fulfillJson(route, []));
      await page.getByTestId("content-tab-banners").click();
      await expect(page.getByTestId("banner-LUTEAL")).toBeVisible();
      await noHorizontalOverflow(page, width);
    });

    test("el editor del artículo cabe sin desborde", async ({ page }) => {
      await seedSession(page, ADMIN_ROLES);
      await mockAll(page);
      await page.route(isArticle(ID_DRAFT), (route) => fulfillJson(route, ARTICLES[0]));
      await page.goto(`${BASE_URL}${CONTENT_PATH}/${ID_DRAFT}`);
      await expect(page.getByTestId("article-editor")).toBeVisible();
      await noHorizontalOverflow(page, width);
    });
  });
}
