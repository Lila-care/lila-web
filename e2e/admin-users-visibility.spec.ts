import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import {
  BASE_URL,
  PREMIUM,
  buildUser,
  expectNoHorizontalOverflow,
  fulfillJson,
  isPlans,
  isUsersExport,
  isUsersList,
  mockAdminApi,
  seedAdmin,
  usersPage,
  isUserDetail,
} from "./support/adminMocks";
import { buildLegacyDetail } from "./support/userDetailMocks";

// Records every list request so the tests can assert the query the UI sent.
async function mockList(page: Page, body = usersPage([buildUser()])) {
  const requests: URL[] = [];
  await page.route(isUsersList, (route) => {
    requests.push(new URL(route.request().url()));
    return fulfillJson(route, body);
  });
  return requests;
}

const PLAN_CATALOG = [
  {
    planId: "premium",
    name: "Premium",
    amountInCents: 1_990_000,
    currency: "COP",
    intervalDays: 30,
    status: "active",
    maxInteractionsPerDay: null,
  },
];

test.describe("Usuarias — tabla", () => {
  test("plan y etapa visibles en español, total y 10 por página", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    const requests = await mockList(
      page,
      usersPage(
        [
          buildUser({
            userId: "u1",
            email: "activa@example.com",
            stage: "subscribed",
            subscriptionStatus: "active",
            plan: PREMIUM,
          }),
          buildUser({
            userId: "u2",
            email: "vencida@example.com",
            stage: "subscribed",
            subscriptionStatus: "past_due",
            plan: PREMIUM,
          }),
          buildUser({
            userId: "u3",
            email: "pregunta@example.com",
            stage: "onboarding_in_progress",
            onboarding: {
              currentQuestionIndex: 7,
              totalQuestions: 18,
              startedAt: "2026-11-01T10:00:00.000Z",
              updatedAt: "2026-11-01T10:00:00.000Z",
            },
          }),
          buildUser({ userId: "u4", email: "completa@example.com" }),
          buildUser({
            userId: "u5",
            email: undefined,
            stage: "unconfirmed",
            accountStatus: "unconfirmed",
          }),
          buildUser({
            userId: "u6",
            email: "quieta@example.com",
            stage: "no_onboarding",
            lastActivityAt: null,
          }),
          buildUser({
            userId: "u7",
            email: "activa-sin-onboarding@example.com",
            stage: "no_onboarding",
          }),
          buildUser({
            userId: "u8",
            email: "invitada@example.com",
            stage: "subscribed",
            subscriptionStatus: "active",
            plan: PREMIUM,
            isInvited: true,
          }),
        ],
        1166,
      ),
    );
    await page.goto(`${BASE_URL}/admin/users`);

    const rows = page.getByTestId("user-row");
    await expect(rows).toHaveCount(8);
    const expected = [
      ["Premium", "Activa"],
      ["Premium", "Pago vencido"],
      ["Free", "Onboarding en pregunta 7 de 18"],
      ["Free", "Onboarding completo"],
      ["Sin email", "Sin confirmar correo"],
      ["Free", "Sin actividad desde el registro"],
      ["Free", "Sin onboarding"],
      ["Invited (cortesía)", "Activa"],
    ];
    for (const [index, [plan, stage]] of expected.entries()) {
      await expect(rows.nth(index)).toContainText(plan);
      await expect(rows.nth(index)).toContainText(stage);
    }
    await expect(rows.nth(0)).toContainText("8 nov");
    await expect(page.getByTestId("users-list")).not.toContainText(
      "onboarding_in_progress",
    );
    await expect(page.getByTestId("users-count")).toHaveText(
      "1.166 usuarias registradas · toca una fila para ver su ficha",
    );
    await expect(page.getByTestId("users-pagination")).toContainText(
      "Mostrando 1–8 de 1.166",
    );
    expect(requests.at(-1)?.searchParams.get("limit")).toBe("10");
  });

  test("los filtros viven en la URL y viajan al BE; 'Limpiar' los quita", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isPlans, (route) => fulfillJson(route, PLAN_CATALOG));
    const requests = await mockList(page);
    await page.goto(
      `${BASE_URL}/admin/users?search=ana&plan=premium&stage=subscribed&activity=7&sort=email&order=asc&page=2`,
    );
    await expect(page.getByTestId("user-row")).toHaveCount(1);

    const params = requests.at(-1)?.searchParams;
    expect(params?.get("search")).toBe("ana");
    expect(params?.get("plan")).toBe("premium");
    expect(params?.get("stage")).toBe("subscribed");
    expect(params?.get("activeInRange")).toBe("true");
    expect(params?.get("from")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(params?.get("to")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(params?.get("sort")).toBe("email");
    expect(params?.get("page")).toBe("2");
    await expect(page.getByTestId("users-search")).toHaveValue("ana");
    await expect(page.getByTestId("users-plan-filter")).toContainText(
      "Premium",
    );
    await expect(page.getByTestId("users-stage-filter")).toContainText(
      "Con plan",
    );
    await expect(page.getByTestId("users-activity-filter")).toContainText(
      "7 días",
    );
    await expect(page.getByTestId("users-count")).toContainText(
      "con estos filtros",
    );

    await page.getByTestId("users-clear-filters").click();
    await expect(page).toHaveURL(/\/admin\/users\?sort=email&order=asc$/);
    await expect(page.getByTestId("users-search")).toHaveValue("");
    await expect(page.getByTestId("users-clear-filters")).toHaveCount(0);
  });

  test("elegir Plan, Etapa y Última actividad actualiza URL y pedido", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isPlans, (route) => fulfillJson(route, PLAN_CATALOG));
    const requests = await mockList(page);
    await page.goto(`${BASE_URL}/admin/users`);
    await expect(page.getByTestId("user-row")).toHaveCount(1);
    // Sin filtros no se acota la actividad.
    expect(requests.at(-1)?.searchParams.has("from")).toBe(false);

    await page.getByTestId("users-plan-filter").click();
    await page.getByRole("option", { name: "Invited (cortesía)" }).click();
    await expect(page).toHaveURL(/plan=invited/);

    await page.getByTestId("users-stage-filter").click();
    await expect(page.getByRole("option")).toHaveCount(6);
    await page.getByRole("option", { name: "Sin confirmar correo" }).click();
    await expect(page).toHaveURL(/stage=unconfirmed/);

    await page.getByTestId("users-activity-filter").click();
    await page.getByRole("option", { name: "30 días" }).click();
    await expect(page).toHaveURL(/activity=30/);

    await page.getByTestId("users-search").fill("ana");
    await expect
      .poll(() => requests.at(-1)?.searchParams.get("search"))
      .toBe("ana");
    const params = requests.at(-1)?.searchParams;
    expect(params?.get("plan")).toBe("invited");
    expect(params?.get("stage")).toBe("unconfirmed");
    expect(params?.get("activeInRange")).toBe("true");
  });

  test("paginación — Siguiente pide la página 2 y queda en la URL", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    const requests: URL[] = [];
    await page.route(isUsersList, (route) => {
      const url = new URL(route.request().url());
      requests.push(url);
      const current = Number(url.searchParams.get("page"));
      const data = Array.from({ length: current === 3 ? 5 : 10 }, (_, i) =>
        buildUser({ userId: `u${current}-${i}` }),
      );
      return fulfillJson(route, usersPage(data, 25, current));
    });
    await page.goto(`${BASE_URL}/admin/users`);

    await expect(page.getByTestId("users-pagination")).toContainText(
      "Mostrando 1–10 de 25",
    );
    await expect(page.getByTestId("users-prev-page")).toBeDisabled();
    await page.getByTestId("users-next-page").click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByTestId("users-pagination")).toContainText(
      "Mostrando 11–20 de 25",
    );
    await page.getByTestId("users-next-page").click();
    await expect(page.getByTestId("users-pagination")).toContainText(
      "Mostrando 21–25 de 25",
    );
    await expect(page.getByTestId("users-next-page")).toBeDisabled();
    expect(requests.at(-1)?.searchParams.get("page")).toBe("3");
  });

  test("cargando, error con reintento y vacío", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    let mode: "error" | "empty" = "error";
    await page.route(isUsersList, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return mode === "error"
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, usersPage([]));
    });
    await page.goto(`${BASE_URL}/admin/users`);

    await expect(page.getByTestId("users-loading")).toBeVisible();
    await expect(page.getByTestId("users-error")).toBeVisible();
    mode = "empty";
    await page
      .getByTestId("users-error")
      .getByRole("button", { name: "Reintentar" })
      .click();
    await expect(page.getByTestId("users-empty")).toContainText(
      "Todavía no hay usuarias",
    );
    await expect(page.getByTestId("users-pagination")).toHaveCount(0);
  });

  test("sin resultados — mensaje y 'Limpiar filtros'", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isUsersList, (route) => {
      const stage = new URL(route.request().url()).searchParams.get("stage");
      return fulfillJson(route, usersPage(stage ? [] : [buildUser()]));
    });
    await page.goto(`${BASE_URL}/admin/users?stage=subscribed`);

    await expect(page.getByTestId("users-no-results")).toContainText(
      "Sin resultados",
    );
    await page.getByTestId("users-no-results-clear").click();
    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.getByTestId("user-row")).toHaveCount(1);
  });

  test("Exportar descarga el CSV de todas las filas filtradas, sin fórmulas", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    const exports: URL[] = [];
    await page.route(isUsersExport, (route) => {
      exports.push(new URL(route.request().url()));
      return fulfillJson(route, {
        data: [
          buildUser({ userId: "a", email: "uno@example.com" }),
          buildUser({
            userId: "b",
            email: '=HYPERLINK("x")@example.com',
            lastActivityAt: null,
            stage: "no_onboarding",
          }),
        ],
      });
    });
    await page.goto(`${BASE_URL}/admin/users?stage=no_onboarding&page=2`);

    const download = page.waitForEvent("download");
    await page.getByTestId("users-export").click();
    const file = await download;

    expect(file.suggestedFilename()).toMatch(
      /^usuarias-\d{4}-\d{2}-\d{2}\.csv$/,
    );
    const csv = await readFile(await file.path(), "utf-8");
    expect(csv).toContain(
      '"Correo","Plan","Etapa","Registrada","Última actividad"',
    );
    expect(csv).toContain('"uno@example.com","Free"');
    expect(csv).toContain('"\'=HYPERLINK(""x"")@example.com"');
    expect(csv).toContain('"Sin actividad desde el registro","2026-11-08",""');
    expect(exports[0].searchParams.get("stage")).toBe("no_onboarding");
    expect(exports[0].searchParams.has("page")).toBe(false);
    expect(exports[0].searchParams.has("limit")).toBe(false);
  });

  test("si la exportación falla se avisa y se puede reintentar", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isUsersExport, (route) =>
      fulfillJson(route, { message: "boom" }, 500),
    );
    await page.goto(`${BASE_URL}/admin/users`);
    await page.getByTestId("users-export").click();

    await expect(page.getByTestId("users-export-error")).toHaveText(
      "No pudimos exportar. Intentá de nuevo.",
    );
    await expect(page.getByTestId("users-export")).toBeEnabled();
  });

  test("la pestaña Template sigue disponible", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.goto(`${BASE_URL}/admin/users`);
    await page.getByRole("tab", { name: "Template" }).click();

    await expect(page.getByRole("tabpanel")).toHaveAttribute(
      "aria-labelledby",
      /template/,
    );
    await expect(page.getByTestId("users-export")).toHaveCount(0);
  });

  test("viewport 1440 — ordenar por columna y abrir la ficha", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedAdmin(page);
    await mockAdminApi(page);
    const requests = await mockList(page);
    await page.route(isUserDetail, (route) =>
      fulfillJson(route, buildLegacyDetail()),
    );
    await page.goto(`${BASE_URL}/admin/users`);

    await page.getByTestId("users-sort-lastActivityAt").click();
    await expect(page).toHaveURL(/sort=lastActivityAt/);
    await expect(page.getByTestId("users-sort-lastActivityAt")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect
      .poll(() => requests.at(-1)?.searchParams.get("order"))
      .toBe("desc");

    await page.getByTestId("user-row").click();
    await expect(page.getByTestId("user-detail-name")).toBeVisible();
    await expectNoHorizontalOverflow(page, 1440);
  });

  for (const width of [1280, 768, 375]) {
    test(`viewport ${width} — sin overflow con un correo muy largo`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 812 });
      await seedAdmin(page);
      await mockAdminApi(page);
      await mockList(
        page,
        usersPage([
          buildUser({
            email:
              "una-direccion-de-correo-extremadamente-larga-sin-cortes@example.com",
          }),
        ]),
      );
      await page.route(isUserDetail, (route) =>
        fulfillJson(route, buildLegacyDetail()),
      );
      await page.goto(`${BASE_URL}/admin/users`);

      await expect(page.getByTestId("user-row")).toHaveCount(1);
      await expectNoHorizontalOverflow(page, width);
      await page.getByTestId("user-row").click();
      await expect(page.getByTestId("user-detail-name")).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
    });
  }
});
