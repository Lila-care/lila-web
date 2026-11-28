import { test, expect, type Page } from "@playwright/test";
import {
  BASE_URL,
  buildUser,
  expectNoHorizontalOverflow,
  fulfillJson,
  isUserDetail,
  isUsersList,
  mockAdminApi,
  seedAdmin,
  usersPage,
} from "./support/adminMocks";
import {
  buildLegacyDetail,
  buildSubscriberDetail,
  buildSubscription,
  buildTimeline,
  buildUserPayment,
} from "./support/userDetailMocks";
import type { DashboardUserDetailDto } from "../src/api/users";

const PRIVACY_NOTE =
  "Por privacidad, este panel solo muestra actividad. El contenido de sus registros, su diario y sus conversaciones con Lila no es visible para el equipo.";

async function openDetail(page: Page, detail: DashboardUserDetailDto) {
  await seedAdmin(page);
  await mockAdminApi(page);
  await page.route(isUserDetail, (route) => fulfillJson(route, detail));
  await page.goto(`${BASE_URL}/admin/users?user=${detail.userId}`);
  await expect(page.getByTestId("user-detail-name")).toBeVisible();
}

test.describe("Detalle de usuaria — contenido", () => {
  test("suscriptora: perfil, cifras, suscripción, pagos y nota de privacidad", async ({
    page,
  }) => {
    await openDetail(page, buildSubscriberDetail());

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Valentina R.",
    );
    await expect(page.getByTestId("user-detail")).toContainText(
      "valentina@example.com",
    );
    await expect(page.getByTestId("user-detail-plan")).toHaveText("Premium");
    await expect(page.getByTestId("user-detail-stage")).toHaveText("Activa");
    await expect(page.getByTestId("user-detail-meta")).toHaveText(
      "Registrada el 5 oct 2026 · Ingresó con Google · Última actividad hace 3 h",
    );

    await expect(page.getByTestId("user-stat-conversations-value")).toHaveText(
      "34",
    );
    await expect(page.getByTestId("user-stat-conversations-note")).toHaveText(
      "▲ 7en los últimos 30 días",
    );
    await expect(page.getByTestId("user-stat-cycle-reports-note")).toHaveText(
      "Sin cambios en los últimos 30 días",
    );
    await expect(page.getByTestId("user-stat-active-days-value")).toHaveText(
      "18",
    );
    await expect(page.getByTestId("user-stat-active-days-note")).toHaveText(
      "de 30en el último mes",
    );

    const subscription = page.getByTestId("user-subscription-panel");
    await expect(subscription).toContainText("Renovación automática con Wompi");
    await expect(page.getByTestId("user-subscription-plan")).toContainText(
      /Premium · \$\s?19\.900 \/ mes/,
    );
    await expect(page.getByTestId("user-subscription-status")).toContainText(
      "Activa",
    );
    await expect(page.getByTestId("user-subscription-period-end")).toHaveText(
      "Próximo cobro5 dic 2026",
    );
    await expect(page.getByTestId("user-subscription-method")).toContainText(
      "Visa •••• 4417",
    );
    await expect(page.getByTestId("user-subscription-started")).toContainText(
      "5 oct 2026",
    );

    const payments = page.getByTestId("user-payment-row");
    await expect(payments).toHaveCount(2);
    await expect(payments.nth(0)).toContainText(
      "Renovación automática · Premium",
    );
    await expect(payments.nth(0)).toContainText("Aprobado");
    await expect(payments.nth(1)).toContainText("Compra · Premium");
    await expect(payments.nth(1)).toContainText("Fallido");
    await expect(payments.nth(1)).toContainText("—");

    await expect(page.getByTestId("user-detail-privacy")).toHaveText(
      PRIVACY_NOTE,
    );
    await expect(page.getByText("Cambiar plan")).toHaveCount(0);
  });

  test("línea de tiempo: lo más reciente primero y lo pendiente aparte", async ({
    page,
  }) => {
    await openDetail(
      page,
      buildLegacyDetail({
        stage: "onboarding_in_progress",
        timeline: buildTimeline(
          {
            registered: "2026-10-05T15:00:00.000Z",
            confirmed: "2026-10-06T15:00:00.000Z",
            onboarding_started: "2026-10-07T15:00:00.000Z",
          },
          "7/18",
        ),
        stoppedAt: "onboarding_question_reached",
      }),
    );

    const done = page.locator('[data-testid^="timeline-"][data-state="done"]');
    await expect(done).toHaveCount(3);
    await expect(done.nth(0)).toHaveAttribute(
      "data-testid",
      "timeline-onboarding_started",
    );
    await expect(done.nth(2)).toHaveAttribute(
      "data-testid",
      "timeline-registered",
    );
    await expect(done.nth(2)).toContainText("5 oct 2026");
    const stopped = page.getByTestId("timeline-onboarding_question_reached");
    await expect(stopped).toHaveAttribute("data-state", "stopped");
    await expect(stopped).toContainText("Se detuvo acá");
    await expect(page.getByTestId("timeline-subscription")).toHaveAttribute(
      "data-state",
      "pending",
    );
    await expect(page.getByTestId("user-detail-note-onboarding")).toBeVisible();
  });

  test("cuenta sin confirmar: notas discretas y correo como nombre", async ({
    page,
  }) => {
    await openDetail(
      page,
      buildLegacyDetail({
        email: "ana@gmail.con",
        accountStatus: "unconfirmed",
        stage: "unconfirmed",
        lastActivityAt: null,
      }),
    );
    await expect(page.getByTestId("user-detail-name")).toHaveText(
      "ana@gmail.con",
    );
    await expect(page.getByTestId("user-detail-meta")).toContainText(
      "Ingresó con correo · Sin actividad",
    );
    await expect(page.getByTestId("user-detail-note-account")).toBeVisible();
    await expect(page.getByTestId("user-detail-note-typo")).toContainText(
      "posible error de tipeo",
      { ignoreCase: true },
    );
  });

  test("respuesta anterior del backend: se degrada sin romperse", async ({
    page,
  }) => {
    const legacy = buildSubscriberDetail();
    delete legacy.activity;
    delete legacy.subscriptionDetail;
    delete legacy.payments;
    await openDetail(page, legacy);

    await expect(page.getByTestId("user-stat-conversations-value")).toHaveText(
      "34",
    );
    await expect(page.getByTestId("user-stat-conversations-note")).toHaveCount(
      0,
    );
    await expect(page.getByTestId("user-stat-active-days-value")).toHaveText(
      "—",
    );
    await expect(page.getByTestId("user-subscription-plan")).toContainText(
      "Premium",
    );
    await expect(
      page.getByTestId("user-subscription-last-payment"),
    ).toContainText("5 nov 2026");
    await expect(page.getByTestId("user-subscription-period-end")).toHaveCount(
      0,
    );
    await expect(page.getByTestId("user-payments-panel")).toHaveCount(0);
    await expect(page.getByTestId("user-detail-privacy")).toBeVisible();
  });

  test("usuaria Free: sin suscripción y sin pagos", async ({ page }) => {
    await openDetail(
      page,
      buildLegacyDetail({ subscriptionDetail: null, payments: [] }),
    );
    await expect(page.getByTestId("user-subscription-empty")).toContainText(
      "plan Free",
    );
    await expect(page.getByTestId("user-subscription-plan")).toHaveCount(0);
    await expect(page.getByTestId("user-payments-empty")).toBeVisible();
  });

  for (const [name, overrides, subtitle, dateRow, method] of [
    [
      "cancelada con Wompi",
      { cancelAtPeriodEnd: true },
      "No se renovará",
      "Vence",
      "Visa •••• 4417",
    ],
    [
      "App Store",
      { source: "apple_iap", paymentMethod: null },
      "Se gestiona en App Store",
      "Renueva",
      "App Store",
    ],
    [
      "Google Play",
      { source: "google_play", paymentMethod: null },
      "Se gestiona en Google Play",
      "Renueva",
      "Google Play",
    ],
    [
      "cortesía",
      { source: "admin_trial", paymentMethod: null, startedAt: null },
      "Cortesía, sin cobros",
      "Vence",
      "—",
    ],
  ] as const) {
    test(`suscripción ${name}`, async ({ page }) => {
      await openDetail(
        page,
        buildSubscriberDetail({
          subscriptionDetail: buildSubscription(overrides),
        }),
      );
      await expect(page.getByTestId("user-subscription-panel")).toContainText(
        subtitle,
      );
      await expect(
        page.getByTestId("user-subscription-period-end"),
      ).toContainText(dateRow);
      await expect(page.getByTestId("user-subscription-method")).toContainText(
        method,
      );
    });
  }

  for (const [intervalDays, suffix] of [
    [365, "/ año"],
    [90, "cada 90 días"],
  ] as const) {
    test(`precio cada ${intervalDays} días`, async ({ page }) => {
      const plan = {
        planId: "p",
        name: "Premium",
        amountInCents: 5_000_000,
        intervalDays,
      };
      await openDetail(
        page,
        buildSubscriberDetail({
          subscriptionDetail: buildSubscription({ plan }),
        }),
      );
      await expect(page.getByTestId("user-subscription-plan")).toContainText(
        suffix,
      );
    });
  }

  test("pago de tienda sin método muestra la tienda", async ({ page }) => {
    await openDetail(
      page,
      buildSubscriberDetail({
        payments: [
          buildUserPayment({ provider: "apple", paymentMethod: null }),
        ],
      }),
    );
    await expect(page.getByTestId("user-payment-row")).toContainText(
      "App Store",
    );
  });
});

test.describe("Detalle de usuaria — estados", () => {
  test("carga, error con reintento y no encontrada", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    let status = 500;
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isUserDetail, async (route) => {
      await gate;
      return status === 200
        ? fulfillJson(route, buildSubscriberDetail())
        : fulfillJson(route, { message: "x" }, status);
    });
    await page.goto(`${BASE_URL}/admin/users?user=u1`);

    await expect(page.getByTestId("user-detail-loading")).toBeVisible();
    await expect(page.getByTestId("user-detail-not-found")).toHaveCount(0);
    await expect(page.getByTestId("user-detail-back")).toBeVisible();
    release();
    await expect(page.getByTestId("user-detail-error")).toBeVisible();
    status = 200;
    await page
      .getByTestId("user-detail-error")
      .getByRole("button", { name: "Reintentar" })
      .click();
    await expect(page.getByTestId("user-detail-name")).toBeVisible();

    status = 404;
    await page.reload();
    await expect(page.getByTestId("user-detail-not-found")).toHaveText(
      "No encontramos a esta usuaria.",
    );
  });
});

test.describe("Detalle de usuaria — navegación", () => {
  async function openList(page: Page) {
    await seedAdmin(page);
    await mockAdminApi(page);
    const requests: string[] = [];
    await page.route(isUsersList, (route) => {
      requests.push(route.request().url());
      return fulfillJson(
        route,
        usersPage(
          Array.from({ length: 10 }, (_, i) =>
            buildUser({ userId: `u${i}`, email: `u${i}@example.com` }),
          ),
          30,
          2,
        ),
      );
    });
    await page.route(isUserDetail, (route) =>
      fulfillJson(route, buildSubscriberDetail()),
    );
    await page.goto(`${BASE_URL}/admin/users?activity=7&page=2`);
    await expect(page.getByTestId("user-row")).toHaveCount(10);
    return requests;
  }

  test("'Volver a Usuarias' conserva filtros, página, scroll y foco sin volver a pedir", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 500 });
    const requests = await openList(page);
    const row = page.getByTestId("user-row").nth(8);
    await row.scrollIntoViewIfNeeded();
    const scrollY = await page.evaluate(() => window.scrollY);
    const requestCount = requests.length;

    await row.click();
    await expect(page).toHaveURL(/activity=7&page=2&user=u8/);
    await expect(page.getByTestId("user-detail-name")).toBeVisible();
    await expect(page.getByTestId("users-page")).toBeHidden();
    await expect(page.getByTestId("user-detail-back")).toHaveText(
      "Volver a Usuarias",
    );
    await expect(page.getByTestId("user-detail-back")).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    await page.getByTestId("user-detail-back").click();
    await expect(page).toHaveURL(/\/admin\/users\?activity=7&page=2$/);
    await expect(page.getByTestId("user-detail")).toHaveCount(0);
    await expect(row).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
    expect(requests).toHaveLength(requestCount);
  });

  test("el botón Atrás del navegador vuelve a la lista y Adelante a la ficha", async ({
    page,
  }) => {
    await openList(page);
    await page.getByTestId("user-row").first().click();
    await expect(page.getByTestId("user-detail")).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/\/admin\/users\?activity=7&page=2$/);
    await expect(page.getByTestId("users-page")).toBeVisible();
    await page.goForward();
    await expect(page.getByTestId("user-detail")).toBeVisible();
  });

  test("tras volver con el botón no queda una ficha duplicada en el historial", async ({
    page,
  }) => {
    await openList(page);
    await page.getByTestId("user-row").first().click();
    await page.getByTestId("user-detail-back").click();
    await expect(page.getByTestId("users-page")).toBeVisible();
    await page.goBack();
    await expect(page).not.toHaveURL(/user=/);
  });

  test("la barra lateral sigue disponible desde la ficha", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openList(page);
    await page.getByTestId("user-row").first().click();
    await expect(page.getByTestId("user-detail")).toBeVisible();
    await page.locator('a[href="/admin/dashboard"]:visible').first().click();
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
    await expect(page.getByTestId("user-detail")).toHaveCount(0);
  });

  test("enlace directo: volver quita ?user y conserva los filtros", async ({
    page,
  }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isUserDetail, (route) =>
      fulfillJson(route, buildSubscriberDetail()),
    );
    await page.goto(`${BASE_URL}/admin/users?activity=7&user=u1`);
    await page.getByTestId("user-detail-back").click();
    await expect(page).toHaveURL(/\/admin\/users\?activity=7$/);
    await expect(page.getByTestId("users-page")).toBeVisible();
  });

  test("desde Resumen el botón dice 'Volver a Resumen'", async ({ page }) => {
    await seedAdmin(page);
    await mockAdminApi(page);
    await page.route(isUserDetail, (route) =>
      fulfillJson(route, buildSubscriberDetail()),
    );
    await page.goto(`${BASE_URL}/admin/dashboard?user=u1`);
    await expect(page.getByTestId("user-detail-back")).toHaveText(
      "Volver a Resumen",
    );
    await page.getByTestId("user-detail-back").click();
    await expect(page.getByTestId("dashboard-page")).toBeVisible();
  });
});

test.describe("Detalle de usuaria — responsive", () => {
  for (const width of [1440, 1280, 768, 375]) {
    test(`viewport ${width} — sin overflow con textos muy largos`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      const longName = "nombremuylargo".repeat(5);
      await openDetail(
        page,
        buildSubscriberDetail({
          preferredName: undefined,
          email: `${longName}@dominio-extremadamente-largo.example.com`,
          payments: [buildUserPayment({ planName: longName })],
        }),
      );
      await expect(page.getByTestId("user-payment-row")).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
      await page.getByTestId("user-detail-notify").click();
      await expect(page.getByTestId("user-notify")).toBeVisible();
      await expectNoHorizontalOverflow(page, width);
    });
  }
});
