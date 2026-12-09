import { test, expect, type Page } from "@playwright/test";
import {
  ADMIN_ROLES,
  API_URL,
  BASE_URL,
  REVIEWER_ROLES,
  fulfillJson,
} from "./support/learnMocks";

// KAN-221: admin shell (grouped sidebar, user chip, rail, tab bar). Every API call is mocked.

function tokenFor(groups: string[], profile: { name?: string; email?: string }) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64");
  const payload = {
    sub: "shell-e2e",
    exp: Math.floor(Date.now() / 1000) + 3600,
    "cognito:groups": groups,
    ...profile,
  };
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.fakesignature`;
}

async function seed(
  page: Page,
  groups: string[],
  profile: { name?: string; email?: string } = {
    name: "Zoleth Oliveros",
    email: "zoleth@lila.app",
  },
) {
  // Registered before any navigation, so nothing reaches the real API. The pages under the
  // shell are not what is tested here: they render their own error state, the shell stays.
  await page.route(`${API_URL}/**`, (route) =>
    fulfillJson(route, { message: "mocked" }, 500),
  );
  await page.goto(`${BASE_URL}/terms`);
  await page.evaluate(
    (token) => localStorage.setItem("lila_id_token", token),
    tokenFor(groups, profile),
  );
}

const SIDEBAR_ROUTES: { path: string; id: string; label: string }[] = [
  { path: "/admin/dashboard", id: "dashboard", label: "Resumen" },
  { path: "/admin/users", id: "users", label: "Usuarias" },
  { path: "/admin/reports", id: "reports", label: "Registros de ciclo" },
  { path: "/admin/forms", id: "forms", label: "Formularios" },
  { path: "/admin/content", id: "content", label: "Artículos de Aprende" },
  { path: "/admin/notifications", id: "notifications", label: "Notificaciones" },
  { path: "/admin/plans", id: "plans", label: "Planes y pagos" },
];

test.describe("Admin shell — sidebar por grupos (AC-1)", () => {
  test("grupos con etiqueta y sus ítems, sin enlaces muertos", async ({ page }) => {
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    const sidebar = page.getByTestId("admin-sidebar");
    await expect(sidebar).toBeVisible();
    expect(((await sidebar.boundingBox()) ?? { width: 0 }).width).toBe(248);

    await expect(page.getByTestId("nav-group-users")).toHaveText("Usuarias");
    await expect(page.getByTestId("nav-group-content")).toHaveText("Contenido");
    await expect(page.getByTestId("nav-group-business")).toHaveText("Negocio");
    const links = sidebar.getByRole("link");
    await expect(links).toHaveText(SIDEBAR_ROUTES.map((route) => route.label));
    await expect(sidebar.getByRole("link", { name: "Conversaciones" })).toHaveCount(0);
    await expect(sidebar.getByText("Configuración")).toHaveCount(0);
    await expect(sidebar.locator("a")).toHaveCount(SIDEBAR_ROUTES.length);
  });

  for (const route of SIDEBAR_ROUTES) {
    test(`ítem activo en ${route.path}`, async ({ page }) => {
      await seed(page, ADMIN_ROLES);
      await page.goto(`${BASE_URL}${route.path}`);
      const sidebar = page.getByTestId("admin-sidebar");
      await expect(sidebar.getByRole("link", { name: route.label })).toHaveAttribute(
        "aria-current",
        "page",
      );
      await expect(sidebar.locator('a[aria-current="page"]')).toHaveCount(1);
      await expect(page.getByTestId(`nav-item-${route.id}`)).toHaveCSS(
        "background-color",
        "rgb(248, 234, 254)",
      );
    });
  }

  test("el ítem inactivo no lleva fondo", async ({ page }) => {
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("nav-item-users")).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
  });

  test("revisora médica: sólo ve Contenido y los grupos vacíos se ocultan", async ({
    page,
  }) => {
    await seed(page, REVIEWER_ROLES);
    await page.goto(`${BASE_URL}/admin/content`);
    const sidebar = page.getByTestId("admin-sidebar");
    await expect(sidebar.getByRole("link")).toHaveText(["Artículos de Aprende"]);
    await expect(page.getByTestId("nav-group-content")).toBeVisible();
    await expect(page.getByTestId("nav-group-users")).toHaveCount(0);
    await expect(page.getByTestId("nav-group-business")).toHaveCount(0);
  });

  test("hay un solo <a> por ítem y el área principal lleva el brillo", async ({ page }) => {
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("nav-item-users").locator("a")).toHaveCount(0);
    await expect(page.getByTestId("admin-bg-glow")).toHaveCSS(
      "background-image",
      /radial-gradient/,
    );
  });
});

test.describe("Admin shell — chip de usuaria (AC-2)", () => {
  test("muestra iniciales, nombre y rol legible", async ({ page }) => {
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("admin-user-avatar")).toHaveText("ZO");
    await expect(page.getByTestId("admin-user-name")).toHaveText("Zoleth Oliveros");
    await expect(page.getByTestId("admin-user-role")).toHaveText("Administradora");
    const avatar = await page.getByTestId("admin-user-avatar").boundingBox();
    expect([avatar?.width, avatar?.height]).toEqual([36, 36]);
    const logout = await page.getByTestId("logout-button").boundingBox();
    expect([logout?.width, logout?.height]).toEqual([36, 36]);
  });

  test("sin nombre usa el correo; sin ambos, un texto neutro", async ({ page }) => {
    await seed(page, ADMIN_ROLES, { email: "ana.torres@lila.app" });
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("admin-user-name")).toHaveText("ana.torres@lila.app");
    await expect(page.getByTestId("admin-user-avatar")).toHaveText("AT");

    await seed(page, ADMIN_ROLES, {});
    await page.goto(`${BASE_URL}/admin/dashboard`);
    await expect(page.getByTestId("admin-user-name")).toHaveText("Mi cuenta");
    await expect(page.getByTestId("admin-user-chip")).not.toContainText("undefined");
  });

  test("cerrar sesión: botón con nombre accesible y vuelve al login", async ({ page }) => {
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    const logout = page.getByRole("button", { name: "Cerrar sesión" });
    await expect(logout).toHaveCount(1);
    await logout.click();
    await expect(page).toHaveURL(/\/admin$/);
    expect(await page.evaluate(() => localStorage.getItem("lila_id_token"))).toBeNull();
  });
});

test.describe("Admin shell — responsive (AC-3)", () => {
  for (const viewport of [
    { width: 768, height: 1024 },
    { width: 375, height: 812 },
  ]) {
    test(`${viewport.width}px — sin desborde horizontal y navegación usable`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await seed(page, ADMIN_ROLES);
      for (const route of SIDEBAR_ROUTES) {
        await page.goto(`${BASE_URL}${route.path}`);
        await expect(page.getByTestId(`nav-item-${route.id}`).or(
          page.getByTestId(`tab-item-${route.id}`),
        ).first()).toBeAttached();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow, route.path).toBeLessThanOrEqual(0);
      }
    });
  }

  test("768px — rail de 80px con los 7 ítems, sin etiquetas de grupo", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    const sidebar = page.getByTestId("admin-sidebar");
    expect((await sidebar.boundingBox())?.width).toBe(80);
    await expect(sidebar.getByRole("link")).toHaveCount(7);
    await expect(page.getByTestId("nav-group-users")).toBeHidden();
    await expect(page.getByTestId("admin-user-name")).toBeHidden();
    await expect(page.getByTestId("logout-button")).toBeVisible();
  });

  test("375px — tab bar con los 7 ítems, navega y marca la activa", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    const tabBar = page.getByTestId("admin-tab-bar");
    await expect(page.getByTestId("admin-sidebar")).toBeHidden();
    await expect(tabBar.getByRole("link")).toHaveCount(7);
    await tabBar.getByTestId("tab-item-reports").click();
    await expect(page).toHaveURL(/\/admin\/reports$/);
    await expect(tabBar.getByTestId("tab-item-reports")).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("375px — la revisora médica ve sólo su ítem", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seed(page, REVIEWER_ROLES);
    await page.goto(`${BASE_URL}/admin/content`);
    await expect(page.getByTestId("admin-tab-bar").getByRole("link")).toHaveCount(1);
  });
});

test.describe("AdminPageHeader", () => {
  test("título, subtítulo y slot derecho en el catálogo", async ({ page }) => {
    await page.goto(`${BASE_URL}/admin/componentes`);
    const header = page.getByTestId("catalog-page-header").getByTestId("admin-page-header");
    await expect(header.getByRole("heading", { name: "Resumen", level: 2 })).toBeVisible();
    await expect(header).toContainText("¿Cómo va Lila?");
    await expect(header.getByRole("button", { name: "30 días" })).toBeVisible();
  });
});

test.describe("AC-4 captura del sidebar a 1440", () => {
  test.use({ viewport: { width: 1440, height: 1264 } });

  test("el sidebar mide 248x1264", async ({ page }) => {
    await seed(page, ADMIN_ROLES);
    await page.goto(`${BASE_URL}/admin/dashboard`);
    const sidebar = page.getByTestId("admin-sidebar");
    await expect(sidebar).toBeVisible();
    const box = await sidebar.boundingBox();
    expect([box?.width, box?.height]).toEqual([248, 1264]);
    if (process.env.KAN221_SCREENSHOT_PATH) {
      await sidebar.screenshot({ path: process.env.KAN221_SCREENSHOT_PATH });
    }
  });
});
