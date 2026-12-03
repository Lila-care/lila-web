import { test, expect, type Page, type Request } from "@playwright/test";

const TOKEN = "opaque.token";
const API = "**/feedback";
const UNSUB = "**/email/unsubscribe";

function captureBodies(page: Page, url: string, status = 204, body?: object) {
  const bodies: Record<string, unknown>[] = [];
  const headers: Record<string, string>[] = [];
  return {
    bodies,
    headers,
    ready: page.route(url, async (route) => {
      const req: Request = route.request();
      if (req.method() !== "POST") return route.fallback();
      bodies.push(req.postDataJSON());
      headers.push(req.headers());
      await route.fulfill({
        status,
        contentType: "application/json",
        body: body ? JSON.stringify(body) : "",
      });
    }),
  };
}

test.describe("/feedback", () => {
  test("AC-2 link with p1 marks the answer and posts once; second question sends only its field", async ({
    page,
  }) => {
    const cap = captureBodies(page, API);
    await cap.ready;
    await page.goto(`/feedback?t=${TOKEN}&p1=se_me_olvida`);

    await expect(page.getByRole("button", { name: "Se me olvida" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByText("Guardamos tu respuesta.")).toBeVisible();
    expect(cap.bodies).toEqual([{ token: TOKEN, p1: "se_me_olvida" }]);
    expect(cap.headers[0].authorization).toBeUndefined();
    // Token is removed from the address bar after being read.
    expect(page.url()).not.toContain("t=");

    await page.getByRole("button", { name: "No", exact: true }).click();
    await expect(page.getByRole("button", { name: "No", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(cap.bodies).toHaveLength(2);
    expect(cap.bodies[1]).toEqual({ token: TOKEN, p2: "no" });
  });

  test("AC-5 'Sí, escríbanme' sends interview si", async ({ page }) => {
    const cap = captureBodies(page, API);
    await cap.ready;
    await page.goto(`/feedback?t=${TOKEN}`);
    expect(cap.bodies).toHaveLength(0);
    await page.getByRole("button", { name: "Sí, escríbanme" }).click();
    await expect(page.getByText("Listo, te escribiremos por WhatsApp. Gracias.")).toBeVisible();
    expect(cap.bodies).toEqual([{ token: TOKEN, interview: "si" }]);
  });

  test("invalid token (401) shows the link-expired message", async ({ page }) => {
    const cap = captureBodies(page, API, 401, { code: "INVALID_TOKEN", message: "raw be text" });
    await cap.ready;
    await page.goto(`/feedback?t=bad&p1=otra`);
    await expect(page.getByText(/Este enlace ya no es válido o venció/)).toBeVisible();
    await expect(page.getByText("raw be text")).toHaveCount(0);
  });

  test("network error shows retry and recovers", async ({ page }) => {
    let fail = true;
    const bodies: unknown[] = [];
    await page.route(API, async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      if (fail) return route.abort();
      bodies.push(route.request().postDataJSON());
      await route.fulfill({ status: 204 });
    });
    await page.goto(`/feedback?t=${TOKEN}&p3=chat_lila`);
    await expect(page.getByText(/No pudimos completar esto/)).toBeVisible();
    fail = false;
    await page.getByRole("button", { name: "Intentar de nuevo" }).click();
    await expect(page.getByText("Guardamos tu respuesta.")).toBeVisible();
    expect(bodies).toEqual([{ token: TOKEN, p3: "chat_lila" }]);
  });

  test("without token shows the invalid-link message and sends nothing", async ({ page }) => {
    const cap = captureBodies(page, API);
    await cap.ready;
    await page.goto("/feedback?p1=otra");
    await expect(page.getByTestId("invalid-link")).toBeVisible();
    expect(cap.bodies).toHaveLength(0);
  });
});

test.describe("/baja", () => {
  test("AC-6 does not send until the click, then confirms", async ({ page }) => {
    const cap = captureBodies(page, UNSUB);
    await cap.ready;
    await page.goto(`/baja?t=${TOKEN}`);
    await expect(page.getByRole("button", { name: "Darme de baja" })).toBeVisible();
    expect(cap.bodies).toHaveLength(0);
    await page.getByRole("button", { name: "Darme de baja" }).click();
    await expect(
      page.getByText("Listo, no te enviaremos más correos como este."),
    ).toBeVisible();
    expect(cap.bodies).toEqual([{ token: TOKEN }]);
  });

  test("401 shows the invalid-link message", async ({ page }) => {
    const cap = captureBodies(page, UNSUB, 401, { code: "INVALID_TOKEN" });
    await cap.ready;
    await page.goto(`/baja?t=bad`);
    await page.getByRole("button", { name: "Darme de baja" }).click();
    await expect(page.getByTestId("invalid-link")).toBeVisible();
  });

  test("503 shows retry", async ({ page }) => {
    const cap = captureBodies(page, UNSUB, 503, { code: "EMAIL_CAMPAIGN_NOT_CONFIGURED" });
    await cap.ready;
    await page.goto(`/baja?t=${TOKEN}`);
    await page.getByRole("button", { name: "Darme de baja" }).click();
    await expect(page.getByRole("button", { name: "Intentar de nuevo" })).toBeVisible();
  });

  test("without token shows the invalid-link message", async ({ page }) => {
    await page.goto("/baja");
    await expect(page.getByTestId("invalid-link")).toBeVisible();
  });
});

test.describe("email campaign responsive 375px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  for (const path of ["/feedback", "/baja"]) {
    test(`AC-9 ${path} has no horizontal scroll`, async ({ page }) => {
      await page.route(API, (route) => route.fulfill({ status: 204 }));
      await page.goto(`${path}?t=${TOKEN}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
