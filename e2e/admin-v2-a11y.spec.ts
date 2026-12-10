import { test, expect, type Page } from "@playwright/test";
import {
  ADMIN_SCREENS,
  mockAdminV2Api,
  openAdminScreen,
  type AdminScreen,
} from "./support/adminV2Mocks";
import { ADMIN_ROLES, API_URL, BASE_URL, seedSession } from "./support/learnMocks";

// KAN-232 AC-3 — screen reader. Every check goes through the accessibility tree (roles,
// accessible names/descriptions, aria snapshots), not through CSS selectors: what a screen
// reader would announce is what is asserted.

test.use({ viewport: { width: 1440, height: 900 } });

// Per screen: every ⓘ must give its explanation to the accessibility tree.
test.describe("A11y — ⓘ (DefinitionTip) en el árbol de accesibilidad", () => {
  for (const screen of ADMIN_SCREENS) {
    test(`${screen.name}: cada ⓘ tiene nombre, descripción asociada y se lee con el teclado`, async ({ page }) => {
      await openAdminScreen(page, screen);

      // The triggers are the buttons whose description is a role=tooltip element.
      const tooltips = page.locator('[role="tooltip"]');
      const count = await tooltips.count();
      let checked = 0;

      for (let index = 0; index < count; index += 1) {
        const tip = tooltips.nth(index);
        // Real tooltip pattern: exactly one button points at it with aria-describedby.
        const tipId = await tip.getAttribute("id");
        const trigger = page.locator(`button[aria-describedby="${tipId}"]`);
        await expect(trigger, "un botón apunta al tooltip con aria-describedby").toHaveCount(1);
        // The ficha keeps the list it came from mounted but hidden: not part of the screen.
        if (!(await trigger.isVisible())) continue;
        checked += 1;

        // Accessible name (what is announced as the button) and description (the explanation).
        await expect(trigger).toHaveAccessibleName(/^¿(Qué|Cómo) .+\?$/);
        await expect(trigger).toHaveAccessibleDescription(/.{15,}/);
        const description = await tip.textContent();
        expect((description ?? "").trim(), "explicación legible").not.toBe("");

        // Keyboard: focus alone shows it (no mouse needed), Escape dismisses it.
        await trigger.focus();
        await expect(tip).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(tip).toBeHidden();
        await trigger.blur();
      }
      expect(checked, `${screen.path} debe tener al menos un ⓘ visible`).toBeGreaterThan(0);
    });
  }

  test("el árbol de accesibilidad de un KPI informativo expone el botón ⓘ con su nombre", async ({ page }) => {
    await openAdminScreen(page, ADMIN_SCREENS[0]);
    const kpi = page.getByTestId("kpi-mrr");
    await expect(kpi).toMatchAriaSnapshot(`
      - text: MRR
      - button "¿Qué es MRR?"
    `);
    // Informative KPIs are not controls: no link, no extra buttons.
    await expect(kpi.getByRole("link")).toHaveCount(0);
    await expect(kpi.getByRole("button")).toHaveCount(1);
  });
});

interface HeadingInfo {
  level: number;
  name: string;
}

async function readHeadings(page: Page): Promise<HeadingInfo[]> {
  const headings = await page.getByRole("heading").all();
  return Promise.all(
    headings.map(async (heading) => ({
      level: await heading.evaluate((el) => {
        const aria = el.getAttribute("aria-level");
        return aria ? Number(aria) : Number(el.tagName.slice(1));
      }),
      name: ((await heading.textContent()) ?? "").trim(),
    })),
  );
}

test.describe("A11y — encabezados y regiones por pantalla", () => {
  for (const screen of ADMIN_SCREENS) {
    test(`${screen.name}: un solo h1, h1→h2→h3 sin saltos, main y nav presentes`, async ({ page }) => {
      await openAdminScreen(page, screen);

      const headings = await readHeadings(page);
      const levels = headings.map((heading) => heading.level);
      expect(levels.filter((level) => level === 1), `h1 de ${screen.path}: ${JSON.stringify(headings)}`).toHaveLength(1);
      expect(levels[0], "el primer encabezado es el h1").toBe(1);
      levels.forEach((level, index) => {
        if (index === 0) return;
        expect(
          level,
          `«${headings[index].name}» (h${level}) salta de h${levels[index - 1]} en ${screen.path}`,
        ).toBeLessThanOrEqual(levels[index - 1] + 1);
      });
      for (const heading of headings) expect(heading.name, "encabezado con texto").not.toBe("");

      // Landmarks: asserted on the aria snapshot of the whole page.
      const tree = await page.locator("body").ariaSnapshot();
      expect(tree).toMatch(/^\s*- navigation "Administración"/m);
      expect(tree).toMatch(/^\s*- main/m);
      await expect(page.getByRole("main")).toHaveCount(1);
    });
  }

  test("en 375 px la navegación (tab bar) sigue siendo un landmark con nombre", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await openAdminScreen(page, ADMIN_SCREENS[0]);
    await expect(page.getByRole("main")).toHaveCount(1);
    const tabBar = page.getByRole("navigation").filter({ has: page.getByRole("link", { name: "Resumen" }) });
    await expect(tabBar.first()).toBeVisible();
    await expect(tabBar.first()).toHaveAccessibleName(/.+/);
  });

  test("en 768 px el rail conserva main y navigation", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await openAdminScreen(page, ADMIN_SCREENS[0]);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("navigation", { name: "Administración" })).toBeVisible();
  });
});

// The loading states: while the data is held back, the screen must announce it (role=status
// with a name or text), not show a silent skeleton.
async function openWhileLoading(page: Page, screen: AdminScreen) {
  await seedSession(page, ADMIN_ROLES);
  await mockAdminV2Api(page);
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  // Registered last = runs first; it parks every API call, then hands it to the mocks.
  await page.route(`${API_URL}/**`, async (route) => {
    await gate;
    await route.fallback();
  });
  await page.goto(`${BASE_URL}${screen.path}`);
  return release;
}

test.describe("A11y — estados de carga con role=status", () => {
  for (const screen of ADMIN_SCREENS) {
    test(`${screen.name}: mientras carga hay un role=status que lo anuncia`, async ({ page }) => {
      const release = await openWhileLoading(page, screen);

      const announced = page
        .getByRole("status")
        .filter({ hasText: /carg/i })
        .or(page.getByRole("status", { name: /carg/i }));
      await expect(announced.first(), `${screen.path} anuncia que está cargando`).toBeAttached();

      release();
      await page.getByTestId(screen.readyTestId).first().waitFor({ state: "visible" });
    });
  }
});
