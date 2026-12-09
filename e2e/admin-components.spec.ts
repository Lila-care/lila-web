import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// KAN-220: dashboard admin base components (informative vs navigable). The dev-only catalog
// `/admin/componentes` renders each component in its states; it makes no API call, so there is
// nothing to mock and no session to seed.

const CATALOG = "/admin/componentes";
const BRAND_PRIMARY_RGB = "rgb(126, 53, 101)";
const BRAND_LIGHT_RGB = "rgb(248, 234, 254)";

async function tabTo(page: Page, testId: string) {
  for (let step = 0; step < 40; step += 1) {
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(
      () => document.activeElement?.closest("[data-testid]")?.getAttribute("data-testid"),
    );
    if (focused === testId) return;
  }
  throw new Error(`Tab never reached ${testId}`);
}

function style(page: Page, testId: string, property: string) {
  return page
    .getByTestId(testId)
    .evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
}

test.describe("AC-1 KPI informativo", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CATALOG);
  });

  test("AC-1 has no link, chevron, border, background or hover state", async ({ page }) => {
    const kpi = page.getByTestId("catalog-kpi-informative");
    await expect(kpi).toBeVisible();
    await expect(kpi.getByRole("link")).toHaveCount(0);
    await expect(kpi.getByTestId("nav-chevron")).toHaveCount(0);
    expect(await style(page, "catalog-kpi-informative", "cursor")).toBe("default");
    expect(await style(page, "catalog-kpi-informative", "border-top-width")).toBe("0px");

    const before = {
      background: await style(page, "catalog-kpi-informative", "background-color"),
      shadow: await style(page, "catalog-kpi-informative", "box-shadow"),
    };
    expect(before.background).toBe("rgba(0, 0, 0, 0)");
    await page.getByTestId("catalog-kpi-informative-value").hover();
    expect(await style(page, "catalog-kpi-informative", "background-color")).toBe(
      before.background,
    );
    expect(await style(page, "catalog-kpi-informative", "box-shadow")).toBe(before.shadow);
    expect(await style(page, "catalog-kpi-informative-value", "cursor")).toBe("default");
  });

  test("AC-1 the (i) explains the metric on hover", async ({ page }) => {
    const tooltip = page.getByTestId("catalog-kpi-informative-definition");
    await expect(tooltip).toBeHidden();
    await page.getByTestId("catalog-kpi-informative-definition-trigger").hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText("volvieron a abrir Lila");
  });

  test("AC-1 the (i) explains the metric on keyboard focus and to screen readers", async ({
    page,
  }) => {
    const trigger = page.getByRole("button", { name: "¿Qué es Retención D30?" });
    const tooltip = page.getByTestId("catalog-kpi-informative-definition");
    await expect(tooltip).toBeHidden();
    await tabTo(page, "catalog-kpi-informative-definition-trigger");
    await expect(trigger).toBeFocused();
    await expect(tooltip).toBeVisible();
    await expect(trigger).toHaveAccessibleDescription(/volvieron a abrir Lila/);
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
  });
});

test.describe("AC-2 KPI y filas navegables", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CATALOG);
  });

  test("AC-2 the navigable KPI shows border, chevron and destination text at rest", async ({
    page,
  }) => {
    const card = page.getByTestId("catalog-kpi-navigable-card");
    await expect(card).toHaveRole("link");
    expect(await style(page, "catalog-kpi-navigable-card", "border-top-width")).toBe("1px");
    await expect(card.getByTestId("nav-chevron")).toBeVisible();
    await expect(page.getByTestId("catalog-kpi-navigable-card-destination")).toHaveText(
      "Ver usuarios →",
    );
    expect(await style(page, "catalog-kpi-navigable-card", "box-shadow")).toBe("none");
  });

  test("AC-2 hover shows the brand border and elevation", async ({ page }) => {
    await page.getByTestId("catalog-kpi-navigable-card").hover();
    await expect
      .poll(() => style(page, "catalog-kpi-navigable-card", "border-top-color"))
      .toBe(BRAND_PRIMARY_RGB);
    await expect
      .poll(() => style(page, "catalog-kpi-navigable-card", "box-shadow"))
      .not.toBe("none");
  });

  test("AC-2 Tab shows the same state and Enter navigates", async ({ page }) => {
    const card = page.getByTestId("catalog-kpi-navigable-card");
    await tabTo(page, "catalog-kpi-navigable-card");
    await expect(card).toBeFocused();
    await expect
      .poll(() => style(page, "catalog-kpi-navigable-card", "border-top-color"))
      .toBe(BRAND_PRIMARY_RGB);
    await expect(card.getByTestId("nav-chevron")).toBeVisible();
    await expect(page.getByTestId("catalog-kpi-navigable-card-destination")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/to=at-risk$/);
  });

  for (const [name, testId, destination] of [
    ["attention row", "catalog-attention-row-item", "attention"],
    ["funnel row", "catalog-funnel-row-item", "funnel"],
    ["user summary row", "catalog-user-row-item", "user-summary"],
    ["users table row", "catalog-table-row", "user-table"],
  ] as const) {
    test(`AC-2 ${name} is one link with a visible chevron, hover state and Enter`, async ({
      page,
    }) => {
      const link = page.getByTestId(testId).getByRole("link");
      await expect(link).toHaveCount(1);
      await expect(link.getByTestId("nav-chevron")).toBeVisible();
      await link.hover();
      await expect
        .poll(() => link.evaluate((el) => getComputedStyle(el).backgroundColor))
        .toBe(BRAND_LIGHT_RGB);

      await page.mouse.move(0, 0);
      await tabTo(page, testId);
      await expect(link).toBeFocused();
      expect(await link.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
        BRAND_LIGHT_RGB,
      );
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(new RegExp(`to=${destination}$`));
    });
  }
});

test.describe("AC-3 componentes del frame", () => {
  test("AC-3 the six status badges render with their label", async ({ page }) => {
    await page.goto(CATALOG);
    for (const [variant, label] of [
      ["active", "Activa"],
      ["at_risk", "En riesgo"],
      ["inactive", "Inactiva"],
      ["unconfirmed", "Sin confirmar"],
      ["onboarding", "En onboarding"],
      ["past_due", "Pago vencido"],
    ] as const) {
      await expect(page.getByTestId(`catalog-badges`).getByTestId(`status-badge-${variant}`)).toHaveText(
        label,
      );
    }
  });

  test("AC-3 funnel, table and cohort cell show their data", async ({ page }) => {
    await page.goto(CATALOG);
    const funnel = page.getByTestId("catalog-funnel-row-item");
    await expect(funnel).toContainText("Onboarding completo");
    await expect(funnel).toContainText("142");
    await expect(funnel).toContainText("84 %");
    await expect(funnel).toContainText("−28 se quedaron");
    await expect(page.getByTestId("users-table-header")).toContainText("Última actividad");
    await expect(page.getByTestId("catalog-table-row")).toContainText("4 de 4");
    const cell = page.getByTestId("catalog-cohort-cell");
    await expect(cell).toHaveText("40 %");
    await expect(cell.getByRole("link")).toHaveCount(0);
    expect(await style(page, "catalog-cohort-cell", "cursor")).toBe("default");
    // color-mix() resolves to a `color(srgb ...)` string; at full intensity it is the plum.
    expect(await style(page, "catalog-cohort-cell", "background-color")).toMatch(
      /^color\(srgb 0\.494\d* 0\.207\d* 0\.396\d*\)$|^rgb\(126, 53, 101\)$/,
    );
  });

  test("AC-3 the filter chip toggles between inactive and active", async ({ page }) => {
    await page.goto(CATALOG);
    const inactive = page.getByTestId("catalog-chip-inactive");
    const active = page.getByTestId("catalog-chip-active");
    await expect(inactive).toHaveAttribute("aria-pressed", "false");
    await expect(active).toHaveAttribute("aria-pressed", "true");
    await active.click();
    await expect(active).toHaveAttribute("aria-pressed", "false");
    await active.click();
    await expect(active).toHaveAttribute("aria-pressed", "true");
  });

  test("AC-3 the new components carry no hard-coded colors", () => {
    const files = [
      "src/Admin/ComponentCatalogPage.tsx",
      "src/Admin/ledger/AttentionNavRow.tsx",
      "src/Admin/ledger/CohortCell.tsx",
      "src/Admin/ledger/FilterChip.tsx",
      "src/Admin/ledger/FunnelNavRow.tsx",
      "src/Admin/ledger/KpiInformative.tsx",
      "src/Admin/ledger/KpiNavigable.tsx",
      "src/Admin/ledger/NavChevron.tsx",
      "src/Admin/ledger/StatusBadge.tsx",
      "src/Admin/ledger/StatusDot.tsx",
      "src/Admin/ledger/StepDashes.tsx",
      "src/Admin/ledger/UserSummaryRow.tsx",
      "src/Admin/ledger/UsersTableHeader.tsx",
      "src/Admin/ledger/UsersTableRow.tsx",
      "src/Admin/ledger/navigableStyles.ts",
      "src/Admin/ledger/statusVariants.ts",
      "src/Admin/ledger/LedgerBar.tsx",
    ];
    const hardCoded = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\[#/;
    for (const file of files) {
      const source = readFileSync(join(process.cwd(), file), "utf8");
      expect(hardCoded.test(source), `${file} has a hard-coded color`).toBe(false);
    }
  });

  test("AC-3 new status tokens are marked pending approval in ledger-tokens.css", () => {
    const css = readFileSync(
      join(process.cwd(), "src/Admin/ledger/ledger-tokens.css"),
      "utf8",
    );
    expect(css).toContain("--status-danger-dot");
    expect(css.match(/PENDING design-token-sync approval/g)?.length ?? 0).toBeGreaterThan(3);
  });
});

test.describe("componentes catalog 375px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("AC-3 has no horizontal overflow of the page", async ({ page }) => {
    await page.goto(CATALOG);
    await expect(page.getByTestId("catalog-table")).toBeVisible();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });
});
