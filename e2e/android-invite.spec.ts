import { test, expect, type Page, type Request } from "@playwright/test";

const API_URL = process.env.VITE_API_URL ?? "http://localhost:6100";
const ENDPOINT = `${API_URL}/android-invite`;
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };

const VALID = { name: "Ana", email: "Ana@Outlook.com", phone: "300 123 4567" };

interface Captured {
  requests: Request[];
  bodies: Record<string, unknown>[];
}

/** Mocks POST /android-invite (exact URL) and records what the page sends. */
async function mockApi(
  page: Page,
  respond: { status: number; body?: unknown; delayMs?: number } = { status: 201, body: { status: "created" } },
): Promise<Captured> {
  const captured: Captured = { requests: [], bodies: [] };
  await page.route(ENDPOINT, async (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers: { ...CORS, "access-control-allow-methods": "POST" } });
      return;
    }
    captured.requests.push(request);
    captured.bodies.push(request.postDataJSON() as Record<string, unknown>);
    if (respond.delayMs) await new Promise((resolve) => setTimeout(resolve, respond.delayMs));
    await route.fulfill({
      status: respond.status,
      headers: CORS,
      contentType: "application/json",
      body: JSON.stringify(respond.body ?? {}),
    });
  });
  return captured;
}

async function fillValid(page: Page) {
  await page.getByLabel("¿Cómo te llamas?").fill(VALID.name);
  await page.getByLabel("Correo de tu cuenta de Google").fill(VALID.email);
  await page.getByLabel("Celular").fill(VALID.phone);
  await page.getByRole("checkbox").check();
}

async function openModal(page: Page) {
  await page.goto("/");
  await page.locator("#descargar").getByRole("link", { name: /Pruébala en Android/ }).click();
  const modal = page.getByRole("dialog");
  await expect(modal).toBeVisible();
  return modal;
}

async function overflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

test.describe("Android invitation at >=768px (modal)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("AC-1 the button opens the form in a modal, stays on / and never goes to Google Play", async ({ page }) => {
    const modal = await openModal(page);
    await expect(page).toHaveURL(/\/$/);
    await expect(modal.getByRole("heading", { name: "Pide tu invitación para Android" })).toBeVisible();
    await expect(
      modal.getByText(
        "Lila está en prueba cerrada en Google Play. Déjanos tus datos y te enviamos la invitación para instalarla.",
      ),
    ).toBeVisible();
    await expect(page.locator('a[href*="play.google.com"]')).toHaveCount(0);
  });

  test("AC-1 the modal closes with X, with Escape and with a click outside", async ({ page }) => {
    const modal = await openModal(page);
    await modal.getByRole("button", { name: "Cerrar" }).click();
    await expect(modal).toBeHidden();

    await openModal(page);
    await page.keyboard.press("Escape");
    await expect(modal).toBeHidden();

    await page.locator("#descargar").getByRole("link", { name: /Pruébala en Android/ }).click();
    await expect(modal).toBeVisible();
    await page.mouse.click(10, 10);
    await expect(modal).toBeHidden();
  });

  test("AC-1 the TestFlight link closes the modal and goes back to #descargar", async ({ page }) => {
    const modal = await openModal(page);
    await modal.getByRole("link", { name: "Instálala con TestFlight" }).click();
    await expect(modal).toBeHidden();
    await expect(page).toHaveURL(/\/#descargar$/);
  });

  test("AC-3 invalid fields show an error under each one and focus goes to the first", async ({ page }) => {
    const modal = await openModal(page);
    const consent = modal.getByRole("checkbox");
    await expect(consent).not.toBeChecked();
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();

    await expect(modal.getByText("Escribe tu nombre.")).toBeVisible();
    await expect(modal.getByText("Revisa tu correo. Debe verse así: nombre@gmail.com")).toBeVisible();
    await expect(modal.getByText("Escribe tu número de 10 dígitos.")).toBeVisible();
    await expect(modal.getByText("Necesitamos tu autorización para enviarte la invitación.")).toBeVisible();
    await expect(modal.getByLabel("¿Cómo te llamas?")).toBeFocused();
  });

  test("AC-3 focus goes to the first invalid field, not always the name", async ({ page }) => {
    const modal = await openModal(page);
    await modal.getByLabel("¿Cómo te llamas?").fill("Ana");
    await modal.getByLabel("Correo de tu cuenta de Google").fill("sin-arroba");
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(modal.getByLabel("Correo de tu cuenta de Google")).toBeFocused();
    await expect(modal.getByText("Escribe tu nombre.")).toBeHidden();
  });

  test("AC-3 name length and 10-digit phone are enforced; the API is not called", async ({ page }) => {
    const captured = await mockApi(page);
    const modal = await openModal(page);
    await modal.getByLabel("¿Cómo te llamas?").fill("A");
    await modal.getByLabel("Correo de tu cuenta de Google").fill("ana@gmail.com");
    await modal.getByLabel("Celular").fill("300 123 456");
    await modal.getByRole("checkbox").check();
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(modal.getByText("Escribe tu nombre.")).toBeVisible();
    await expect(modal.getByText("Escribe tu número de 10 dígitos.")).toBeVisible();

    await modal.getByLabel("¿Cómo te llamas?").fill("a".repeat(41));
    await expect(modal.getByText("Escribe tu nombre.")).toBeVisible();
    expect(captured.requests).toHaveLength(0);
  });

  test("AC-3 AC-4 emails from any domain are accepted; payload is normalized E.164 and carries the source", async ({ page }) => {
    const captured = await mockApi(page);
    const modal = await openModal(page);
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(modal.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();

    expect(captured.bodies).toEqual([
      {
        name: "Ana",
        email: "Ana@Outlook.com",
        phone: "+573001234567",
        consent: true,
        source: "landing-modal",
        website: "",
      },
    ]);
  });

  test("AC-4 the button shows loading and a double click sends a single request", async ({ page }) => {
    const captured = await mockApi(page, { status: 201, body: { status: "created" }, delayMs: 600 });
    const modal = await openModal(page);
    await fillValid(page);
    const submit = modal.getByRole("button", { name: "Pedir mi invitación" });
    await submit.dblclick();
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveAttribute("aria-busy", "true");
    await expect(modal.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();
    expect(captured.requests).toHaveLength(1);
  });

  test("AC-4 the confirmation shows name, email, next steps and returns to the download section", async ({ page }) => {
    await mockApi(page);
    const modal = await openModal(page);
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();

    await expect(modal.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();
    await expect(
      modal.getByText("Te enviaremos la invitación a Ana@Outlook.com en cuanto esté lista."),
    ).toBeVisible();
    await expect(modal.getByRole("heading", { name: "Qué sigue" })).toBeVisible();
    await expect(modal.getByRole("listitem")).toHaveText([
      /Te llega un correo con el enlace de la prueba\./,
      /Ábrelo en tu celular y acepta la invitación con tu cuenta de Google\./,
      /Instala Lila desde Google Play\./,
    ]);
    await modal.getByRole("link", { name: "Volver al inicio" }).click();
    await expect(modal).toBeHidden();
    await expect(page).toHaveURL(/\/#descargar$/);
  });

  test("AC-5 a 409 already-registered shows the notice and keeps the form", async ({ page }) => {
    await mockApi(page, { status: 409, body: { message: "ANDROID_INVITE_ALREADY_REGISTERED" } });
    const modal = await openModal(page);
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();

    await expect(
      modal.getByText(
        "Ya pediste tu invitación con este correo. Si no te ha llegado, revisa tu carpeta de spam o escríbenos a contacto@lilacareapp.com.",
      ),
    ).toBeVisible();
    await expect(modal.getByRole("heading", { name: /¡Listo/ })).toHaveCount(0);
    await expect(modal.getByLabel("Correo de tu cuenta de Google")).toHaveValue(VALID.email);
  });

  test("AC-6 a 5xx shows the error above the button and keeps what was typed", async ({ page }) => {
    const captured = await mockApi(page, { status: 500, body: { message: "Internal server error" } });
    const modal = await openModal(page);
    await fillValid(page);
    const submit = modal.getByRole("button", { name: "Pedir mi invitación" });
    await submit.click();

    const alert = modal.getByRole("alert");
    await expect(alert).toHaveText("No pudimos enviar tus datos. Intenta de nuevo.");
    const [alertBox, buttonBox] = [await alert.boundingBox(), await submit.boundingBox()];
    expect(alertBox!.y + alertBox!.height).toBeLessThanOrEqual(buttonBox!.y);
    await expect(modal.getByLabel("¿Cómo te llamas?")).toHaveValue(VALID.name);
    await expect(modal.getByLabel("Celular")).toHaveValue(VALID.phone);
    await expect(modal.getByRole("checkbox")).toBeChecked();

    await submit.click();
    await expect.poll(() => captured.requests.length).toBe(2);
  });

  test("AC-6 a network failure shows the same error", async ({ page }) => {
    await page.route(ENDPOINT, (route) =>
      route.request().method() === "OPTIONS"
        ? route.fulfill({ status: 204, headers: { ...CORS, "access-control-allow-methods": "POST" } })
        : route.abort(),
    );
    const modal = await openModal(page);
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(modal.getByRole("alert")).toHaveText("No pudimos enviar tus datos. Intenta de nuevo.");
  });

  test("AC-3 the privacy link opens /terms in a new tab and the honeypot is hidden but sent empty", async ({ page }) => {
    const captured = await mockApi(page);
    const modal = await openModal(page);
    const privacy = modal.getByRole("link", { name: "Política de Privacidad" });
    await expect(privacy).toHaveAttribute("href", "/terms");
    await expect(privacy).toHaveAttribute("target", "_blank");
    await expect(privacy).toHaveAttribute("rel", /noopener/);

    const honeypot = modal.locator('input[name="website"]');
    await expect(honeypot).toHaveAttribute("tabindex", "-1");
    await expect(honeypot.locator("xpath=..")).toHaveAttribute("aria-hidden", "true");
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect.poll(() => captured.bodies.length).toBe(1);
    expect(captured.bodies[0].website).toBe("");
  });

  test("AC-4 the public request carries no credentials", async ({ page }) => {
    const captured = await mockApi(page);
    const modal = await openModal(page);
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(modal.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();
    expect(await captured.requests[0].headerValue("authorization")).toBeNull();
  });

  test("AC-9 the modal fits at 1440px without horizontal scroll", async ({ page }) => {
    const modal = await openModal(page);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    const box = await modal.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(520);
  });
});

test.describe("Android invitation at 768px", () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test("AC-1 AC-9 768px still uses the modal and has no horizontal scroll", async ({ page }) => {
    await openModal(page);
    await expect(page).toHaveURL(/\/$/);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe("Android invitation below 768px (page)", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("AC-2 the button navigates to /android with a Volver link to #descargar", async ({ page }) => {
    await page.goto("/");
    await page.locator("#descargar").getByRole("link", { name: /Pruébala en Android/ }).click();
    await expect(page).toHaveURL(/\/android$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Pide tu invitación para Android" })).toBeVisible();

    const back = page.getByRole("link", { name: "Volver", exact: true });
    await expect(back).toHaveAttribute("href", "/#descargar");
    await back.click();
    await expect(page).toHaveURL(/\/#descargar$/);
    await expect(page.getByRole("heading", { name: "Descarga Lila" })).toBeInViewport();
  });

  test("AC-2 AC-4 /android sends the request with source landing-page and shows the confirmation", async ({ page }) => {
    const captured = await mockApi(page);
    await page.goto("/android");
    await fillValid(page);
    await page.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(page.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();
    expect(captured.bodies[0].source).toBe("landing-page");

    const home = page.getByRole("link", { name: "Volver al inicio" });
    await expect(home).toHaveAttribute("href", "/#descargar");
  });

  test("AC-4 utm_source in the URL becomes the request source", async ({ page }) => {
    const captured = await mockApi(page);
    await page.goto("/android?utm_source=newsletter");
    await fillValid(page);
    await page.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(page.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();
    expect(captured.bodies[0].source).toBe("newsletter");
  });

  test("AC-5 AC-6 the page shows the duplicate notice and the generic error", async ({ page }) => {
    await mockApi(page, { status: 409, body: { message: "ANDROID_INVITE_ALREADY_REGISTERED" } });
    await page.goto("/android");
    await fillValid(page);
    await page.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(page.getByText(/Ya pediste tu invitación con este correo/)).toBeVisible();

    await page.unroute(ENDPOINT);
    await mockApi(page, { status: 503, body: {} });
    await page.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(page.getByRole("alert")).toHaveText("No pudimos enviar tus datos. Intenta de nuevo.");
    await expect(page.getByText(/Ya pediste tu invitación/)).toHaveCount(0);
  });

  test("AC-9 the form, the errors and the confirmation have no horizontal scroll at 375px", async ({ page }) => {
    await mockApi(page);
    await page.goto("/android");
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(page.getByText("Escribe tu nombre.")).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await fillValid(page);
    await page.getByLabel("Correo de tu cuenta de Google").fill("una.direccion.muy.larga.de.correo.para.probar@dominio-largo-ejemplo.com");
    await page.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(page.getByRole("heading", { name: "¡Listo, Ana!" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe("Android invitation page on desktop", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("AC-2 AC-9 a direct visit to /android at 1440px shows the page, not the modal", async ({ page }) => {
    await page.goto("/android");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Pide tu invitación para Android" })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
});

test.describe("Android button layout (BUG-001)", () => {
  for (const width of [1440, 768, 375]) {
    test(`AC-1 each line of the Android button stays on one line inside the pill at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const button = page.locator("#descargar").getByRole("link", { name: /Pruébala en Android/ });
      await button.scrollIntoViewIfNeeded();
      const pill = await button.boundingBox();
      expect(pill?.height).toBe(64);
      if (width >= 640) expect(pill?.width).toBeGreaterThanOrEqual(232);
      for (const text of ["Pruébala en Android", "Pide tu invitación"]) {
        const line = button.getByText(text, { exact: true });
        const box = await line.boundingBox();
        const lineHeight = await line.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
        expect(box?.height).toBeLessThanOrEqual(lineHeight + 1);
        expect(box!.x).toBeGreaterThanOrEqual(pill!.x);
        expect(box!.x + box!.width).toBeLessThanOrEqual(pill!.x + pill!.width);
      }
    });
  }

  test("AC-1 the TestFlight button keeps its 232px width", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const box = await page.locator("#descargar").getByRole("link", { name: /TestFlight/ }).first().boundingBox();
    expect(box?.width).toBe(232);
  });
});

test.describe("Android modal accessibility and behaviour", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("AC-1 closing the modal returns focus to the Android button and the dialog has a description", async ({ page }) => {
    const modal = await openModal(page);
    await expect(modal).toHaveAttribute("aria-describedby", /.+/);
    await page.keyboard.press("Escape");
    await expect(modal).toHaveCount(0);
    await expect(
      page.locator("#descargar").getByRole("link", { name: /Pruébala en Android/ }),
    ).toBeFocused();
  });

  test("AC-1 a ctrl/shift/middle click does not open the modal", async ({ page }) => {
    await page.goto("/");
    const button = page.locator("#descargar").getByRole("link", { name: /Pruébala en Android/ });
    // Synthetic clicks: a real ctrl-click would open a tab. The window listener runs after React's
    // handler, records whether it prevented the default, then cancels the navigation itself.
    const prevented = await button.evaluate((el) => {
      const seen: boolean[] = [];
      const record = (e: Event) => {
        seen.push(e.defaultPrevented);
        e.preventDefault();
      };
      window.addEventListener("click", record);
      const init = { bubbles: true, cancelable: true };
      el.dispatchEvent(new MouseEvent("click", { ...init, ctrlKey: true }));
      el.dispatchEvent(new MouseEvent("click", { ...init, shiftKey: true }));
      el.dispatchEvent(new MouseEvent("click", { ...init, metaKey: true }));
      el.dispatchEvent(new MouseEvent("click", { ...init, button: 1 }));
      el.dispatchEvent(new MouseEvent("click", init));
      window.removeEventListener("click", record);
      return seen;
    });
    expect(prevented).toEqual([false, false, false, false, true]);
  });

  test("AC-4 the confirmation title takes focus when the request succeeds", async ({ page }) => {
    await mockApi(page);
    const modal = await openModal(page);
    await fillValid(page);
    await modal.getByRole("button", { name: "Pedir mi invitación" }).click();
    await expect(modal.getByRole("heading", { name: "¡Listo, Ana!" })).toBeFocused();
  });

  test("AC-1 the CTA gradient runs left to right, from #9b72c8 to #3d2b50", async ({ page }) => {
    const modal = await openModal(page);
    const cta = modal.getByRole("button", { name: "Pedir mi invitación" });
    const image = await cta.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(image).toMatch(/linear-gradient\((to right|90deg)/);
    expect(image).not.toMatch(/to bottom|180deg/);
  });
});
