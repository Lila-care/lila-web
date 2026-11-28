import { test, expect, type Page } from "@playwright/test";
import {
  API_URL,
  BASE_URL,
  PREMIUM,
  buildStats,
  buildUser,
  expectNoHorizontalOverflow,
  fulfillJson,
  isUsersList,
  isStats,
  isUserDetail,
  mockAdminApi,
  seedAdmin,
  usersPage,
} from "./support/adminMocks";
import { REVIEWER_ROLES } from "./support/learnMocks";

async function openResumen(page: Page) {
  await page.goto(`${BASE_URL}/admin/dashboard`);
}

test.describe("Admin Resumen — indicadores", () => {
  test("happy path — tres indicadores con variación contra el periodo anterior", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await openResumen(page);

    await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("128");
    await expect(page.getByTestId("kpi-new-users-delta")).toContainText(
      /▲\s28\s%/,
    );
    await expect(page.getByTestId("kpi-new-users-delta")).toContainText(
      "vs. 30 días anteriores",
    );
    await expect(page.getByTestId("kpi-active-users-value")).toHaveText("342");
    await expect(page.getByTestId("kpi-active-users-delta")).toContainText(
      /▼\s5\s%/,
    );
    await expect(page.getByTestId("kpi-retention")).toContainText(
      "Retención a 30 días",
    );
    await expect(page.getByTestId("kpi-retention-value")).toHaveText(/68\s%/);
    await expect(page.getByTestId("kpi-retention-delta")).toContainText(
      /▲\s3\spts/,
    );
    // Subir es verde y bajar es rojo.
    await expect(
      page.getByTestId("kpi-new-users-delta").getByText("28", { exact: false }),
    ).toHaveCSS("color", "rgb(34, 197, 94)");
    await expect(
      page
        .getByTestId("kpi-active-users-delta")
        .getByText("5", { exact: false }),
    ).toHaveCSS("color", "rgb(251, 54, 64)");
  });

  test("sin base en el periodo anterior muestra '—' y sin cohorte no inventa 0 %", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isStats, (route) =>
      fulfillJson(
        route,
        buildStats({
          previous: { newUsers: 0, activeUsers: 0, retentionRate: null },
          retention: {
            newUsersInRange: 0,
            returned: 0,
            rate: 0,
            unconfirmedCount: 0,
          },
        }),
      ),
    );
    await openResumen(page);

    for (const id of ["new-users", "active-users", "retention"]) {
      const delta = page.getByTestId(`kpi-${id}-delta`);
      await expect(delta).toContainText("—");
      await expect(delta).not.toContainText(/[▲▼]/);
    }
    await expect(page.getByTestId("kpi-retention-value")).toHaveText("—");
  });

  test("cambio de rango — pide days=7, avisa que actualiza y anuncia el resultado", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isStats, async (route) => {
      const days = Number(
        new URL(route.request().url()).searchParams.get("days"),
      );
      if (days === 7) await gate;
      return fulfillJson(
        route,
        buildStats({
          range: { days, from: "2026-11-01", to: "2026-11-28" },
          newUsers: { total: days, byDay: [] },
        }),
      );
    });
    await openResumen(page);
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("30");
    await expect(page.getByTestId("range-30")).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.getByTestId("range-7").click();

    await expect(page.getByTestId("range-loading")).toHaveText("Actualizando…");
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("30");
    release();
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("7");
    await expect(page.getByTestId("kpi-new-users-delta")).toContainText(
      "vs. 7 días anteriores",
    );
    await expect(page.getByTestId("dashboard-live-region")).toHaveText(
      "Mostrando datos de los últimos 7 días.",
    );
  });

  test("cargando y luego error con reintento", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    let fail = true;
    await page.route(isStats, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return fail
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, buildStats());
    });
    await openResumen(page);

    await expect(page.getByTestId("dashboard-loading")).toBeVisible();
    await expect(page.getByTestId("dashboard-error")).toContainText(
      "No pudimos cargar el resumen.",
    );
    fail = false;
    await page
      .getByTestId("dashboard-error")
      .getByRole("button", { name: "Reintentar" })
      .click();
    await expect(page.getByTestId("kpi-new-users-value")).toHaveText("128");
    // Funnel, atención, actividad y perfiles ya no están en el Resumen.
    for (const gone of [
      "funnel-section",
      "attention-section",
      "activity-section",
      "tier-section",
    ]) {
      await expect(page.getByTestId(gone)).toHaveCount(0);
    }
  });
});

test.describe("Admin Resumen — usuarias recientes", () => {
  test("pide las 8 últimas registradas y la fila abre la ficha", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    const recent = [
      buildUser({
        userId: "u0",
        email: "premium@example.com",
        subscriptionStatus: "active",
        plan: PREMIUM,
      }),
      buildUser({
        userId: "u1",
        email: "cortesia@example.com",
        subscriptionStatus: "active",
        plan: PREMIUM,
        isInvited: true,
      }),
      buildUser({ userId: "u2", email: undefined, lastActivityAt: null }),
      ...Array.from({ length: 5 }, (_, i) =>
        buildUser({ userId: `x${i}`, email: `x${i}@example.com` }),
      ),
    ];
    const queries: Record<string, string>[] = [];
    await page.route(isUsersList, (route) => {
      const { searchParams } = new URL(route.request().url());
      queries.push(Object.fromEntries(searchParams));
      return fulfillJson(route, usersPage(recent, 1166));
    });
    await page.route(isUserDetail, (route) =>
      fulfillJson(route, {
        ...recent[1],
        tiers: [],
        timeline: [],
        stoppedAt: null,
        summary: {
          conversations: 0,
          cycleReports: 0,
          plan: PREMIUM,
          subscriptionStatus: "active",
          lastPayment: null,
        },
      }),
    );
    await openResumen(page);

    const rows = page.getByTestId("recent-user-row");
    await expect(rows).toHaveCount(8);
    expect(queries[0]).toEqual({
      sort: "createdAt",
      order: "desc",
      limit: "8",
      page: "1",
    });
    await expect(rows.nth(0)).toContainText("Premium");
    await expect(rows.nth(0)).toContainText("hace 3 h");
    await expect(rows.nth(1)).toContainText("Invited (cortesía)");
    await expect(rows.nth(2)).toContainText("Sin email");
    await expect(rows.nth(2)).toContainText("Free");
    await expect(rows.nth(2)).toContainText("—");

    await rows.nth(1).click();
    await expect(page).toHaveURL(/\/admin\/dashboard\?user=u1/);
    // La ficha usa la misma etiqueta de plan que la fila.
    await expect(page.getByTestId("user-detail-plan")).toHaveText(
      "Invited (cortesía)",
    );
    await page.getByTestId("user-detail-back").click();
    await expect(page.getByTestId("user-detail")).toHaveCount(0);
    await expect(rows.nth(1)).toBeFocused();
  });

  test("vacío, error con reintento y 'Ver todas las usuarias'", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    let fail = true;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isUsersList, async (route) => {
      await gate;
      return fail
        ? fulfillJson(route, { message: "boom" }, 500)
        : fulfillJson(route, usersPage([]));
    });
    await openResumen(page);

    await expect(page.getByTestId("recent-users-loading")).toBeVisible();
    release();
    await expect(page.getByTestId("recent-users-error")).toContainText(
      "No pudimos cargar las usuarias recientes.",
    );
    fail = false;
    await page
      .getByTestId("recent-users-error")
      .getByRole("button", { name: "Reintentar" })
      .click();
    await expect(page.getByTestId("recent-users-empty")).toHaveText(
      "Todavía no hay usuarias registradas.",
    );

    await page.getByTestId("recent-users-view-all").click();
    await expect(page).toHaveURL(/\/admin\/users$/);
  });
});

test.describe("Admin layout — sidebar, rail y tab bar", () => {
  test("sidebar 1440 — grupos, sección activa y chip con la sesión real", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await seedAdmin(page, { name: "Andrea Ruiz" });
    await mockAdminApi(page);
    await openResumen(page);

    const sidebar = page.getByTestId("admin-sidebar");
    expect((await sidebar.boundingBox())?.width).toBe(248);
    for (const group of ["Usuarias", "Contenido", "Negocio"]) {
      await expect(sidebar.locator("p", { hasText: group })).toBeVisible();
    }
    await expect(sidebar.getByRole("link")).toHaveCount(7);
    await expect(sidebar).not.toContainText("Configuración");
    await expect(sidebar).not.toContainText("Conversaciones");
    await expect(page.getByTestId("admin-user-chip")).toContainText(
      "Andrea Ruiz",
    );
    await expect(page.getByTestId("admin-user-chip")).toContainText("AR");
    await expect(page.getByTestId("admin-user-chip")).toContainText(
      "Administradora",
    );

    await expect(page.getByTestId("nav-item-dashboard")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await sidebar.getByRole("link", { name: "Usuarias" }).click();
    await expect(page.getByTestId("users-page")).toBeVisible();
    await expect(page.getByTestId("nav-item-users")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await sidebar.getByRole("link", { name: "Planes y pagos" }).click();
    await expect(page.getByTestId("plans-page")).toBeVisible();
    await sidebar.getByRole("link", { name: "Reportes" }).click();
    await expect(page.getByTestId("reports-page")).toBeVisible();
    await sidebar.getByRole("link", { name: "Resumen" }).click();
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
  });

  test("sin nombre en el token el chip usa el correo; logout vuelve a /admin", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(`${API_URL}/auth/logout`, (route) =>
      fulfillJson(route, {}),
    );
    await openResumen(page);

    await expect(page.getByTestId("admin-user-chip")).toContainText(
      "andrea.ruiz@lila.app",
    );
    await page.getByTestId("logout-button").click();
    await expect(page).toHaveURL(/\/admin$/);
  });

  test("la revisora médica solo ve Contenido", async ({ page }) => {
    await seedAdmin(page, { "cognito:groups": REVIEWER_ROLES });
    await page.route(`${API_URL}/admin/learn/**`, (route) =>
      fulfillJson(route, []),
    );
    await page.goto(`${BASE_URL}/admin/content`);

    const sidebar = page.getByTestId("admin-sidebar");
    await expect(sidebar.getByRole("link")).toHaveCount(1);
    await expect(
      sidebar.getByRole("link", { name: "Artículos de Aprende" }),
    ).toBeVisible();
    await expect(sidebar.locator("p", { hasText: "Negocio" })).toHaveCount(0);
    await expect(page.getByTestId("admin-user-chip")).toContainText(
      "Revisora médica",
    );
  });

  test("rail 768 — 80px con ícono y label, alto completo", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 600 });
    await seedAdmin(page);
    await mockAdminApi(page);
    await openResumen(page);

    await expect(page.getByTestId("kpi-strip")).toBeVisible();
    const sidebar = page.getByTestId("admin-sidebar");
    const box = await sidebar.boundingBox();
    expect(box?.width).toBe(80);
    const pageHeight = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    expect(box?.height).toBeGreaterThanOrEqual(pageHeight - 1);
    await expect(
      page.getByTestId("nav-item-users").getByText("Usuarias").first(),
    ).toBeVisible();
    await expect(page.getByTestId("logout-button")).toBeVisible();
    await expect(page.getByTestId("admin-tab-bar")).toBeHidden();
    await expectNoHorizontalOverflow(page, 768);
  });

  test("375 — tab bar, logout al final y sin overflow horizontal", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isUsersList, (route) =>
      fulfillJson(
        route,
        usersPage([
          buildUser({
            email: "una-direccion-de-correo-muy-larga-para-probar@example.com",
          }),
        ]),
      ),
    );
    await openResumen(page);

    await expect(page.getByTestId("recent-user-row")).toHaveCount(1);
    await expect(page.getByTestId("admin-sidebar")).toBeHidden();
    await expect(page.getByTestId("admin-tab-bar")).toBeVisible();
    await page.getByTestId("logout-button-mobile").scrollIntoViewIfNeeded();
    const logout = await page.getByTestId("logout-button-mobile").boundingBox();
    const tabBar = await page.getByTestId("admin-tab-bar").boundingBox();
    expect(logout && tabBar).toBeTruthy();
    if (logout && tabBar) {
      expect(logout.y + logout.height).toBeLessThanOrEqual(tabBar.y);
    }
    await expectNoHorizontalOverflow(page, 375);

    await page.getByTestId("tab-item-users").click();
    await expect(page.getByTestId("users-page")).toBeVisible();
    await expectNoHorizontalOverflow(page, 375);
  });
});

test.describe("Admin Reports", () => {
  test("happy path — tabla de desglose diario", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.goto(`${BASE_URL}/admin/reports`);

    await expect(page.getByTestId("report-row")).toHaveCount(1);
  });

  test("estado de error — muestra mensaje si la API falla", async ({
    page,
  }) => {
    await seedAdmin(page);
    await page.route(isStats, (route) =>
      fulfillJson(route, { message: "Internal error" }, 500),
    );
    await page.goto(`${BASE_URL}/admin/reports`);

    await expect(page.getByTestId("reports-error")).toBeVisible();
  });
});
