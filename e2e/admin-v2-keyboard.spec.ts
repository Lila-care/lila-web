import { test, expect, type Locator, type Page } from "@playwright/test";
import { ADMIN_SCREENS, openAdminScreen, type AdminScreen } from "./support/adminV2Mocks";

// KAN-232 AC-2 — keyboard. On every screen of the redesigned admin, one element of each kind
// (link row / card, tab, range, filter, field, button, ⓘ) must (1) be reachable by walking
// with Tab, (2) paint a visible focus indicator when it gets focus by keyboard (outline or
// ring: width > 0 and a color with at least 3:1 contrast against what is behind it, WCAG
// 1.4.11), and (3) do its job with the keyboard (Enter / arrows).

const MAX_TABS = 160;

interface FocusIndicator {
  focusVisible: boolean;
  kind: "outline" | "ring" | "none";
  width: number;
  contrast: number;
}

// Walks forward with Tab from the top of the document until `target` owns the focus.
async function tabTo(page: Page, target: Locator): Promise<void> {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  for (let step = 0; step < MAX_TABS; step += 1) {
    await page.keyboard.press("Tab");
    const focused = await target.evaluate((el) => el === document.activeElement);
    if (focused) return;
  }
  throw new Error(`Not reachable with Tab in ${MAX_TABS} steps: ${target}`);
}

// Reads the focus indicator of the focused element from the computed `:focus-visible` style.
// The color is resolved through a canvas so any CSS color syntax (rgb, oklch, color-mix) works.
async function readFocusIndicator(target: Locator): Promise<FocusIndicator> {
  // Focus rings fade in (`transition-[color,box-shadow]`): read them once settled.
  await target.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  return target.evaluate((el): FocusIndicator => {
    const toRgba = (css: string): [number, number, number, number] => {
      const ctx = document.createElement("canvas").getContext("2d")!;
      ctx.canvas.width = 1;
      ctx.canvas.height = 1;
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    // Composites the backgrounds from `start` upwards until one is opaque (white at the end).
    const backdrop = (start: Element | null): [number, number, number] => {
      const layers: [number, number, number, number][] = [];
      for (let node = start; node; node = node.parentElement) {
        const layer = toRgba(getComputedStyle(node).backgroundColor);
        if (layer[3] > 0) layers.push(layer);
        if (layer[3] === 1) break;
      }
      return layers.reduceRight<[number, number, number]>(
        (under, [r, g, b, a]) => [
          r * a + under[0] * (1 - a),
          g * a + under[1] * (1 - a),
          b * a + under[2] * (1 - a),
        ],
        [255, 255, 255],
      );
    };
    const luminance = ([r, g, b]: number[]) => {
      const lin = (c: number) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    };
    const ratio = (a: number[], b: number[]) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    };

    const style = getComputedStyle(el);
    const focusVisible = el.matches(":focus-visible");
    const outlineWidth = parseFloat(style.outlineWidth);
    if (style.outlineStyle !== "none" && outlineWidth > 0) {
      // An outline drawn inside the box (negative offset) sits over the element's own fill;
      // an outer one sits over what is behind the element.
      const inside = parseFloat(style.outlineOffset) < 0;
      const under = backdrop(inside ? el : el.parentElement);
      // A translucent outline is judged as it looks over the backdrop.
      const [r, g, b, a] = toRgba(style.outlineColor);
      const shown = [r, g, b].map((c, i) => c * a + under[i] * (1 - a));
      return { focusVisible, kind: "outline", width: outlineWidth, contrast: ratio(shown, under) };
    }
    // Ring: Tailwind composes several comma-separated shadows (`color x y blur spread`); the
    // ring is the one with a spread and a visible color.
    const shadows = style.boxShadow.split(/,\s*(?![^(]*\))/);
    for (const shadow of shadows) {
      const parts = shadow.match(/^(.*?\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px\s+([\d.]+)px/);
      if (!parts || parseFloat(parts[5]) <= 0) continue;
      const [r, g, b, a] = toRgba(parts[1]);
      if (a === 0) continue;
      // A translucent ring is judged as it looks over the backdrop.
      const under = backdrop(el.parentElement);
      const shown = [r, g, b].map((c, i) => c * a + under[i] * (1 - a));
      return {
        focusVisible,
        kind: "ring",
        width: parseFloat(parts[5]),
        contrast: ratio(shown, under),
      };
    }
    return { focusVisible, kind: "none", width: 0, contrast: 0 };
  });
}

interface Probe {
  kind: string;
  locate: (page: Page) => Locator;
  // Puts the element in a state where it can be reached (fills a form so a button enables).
  prepare?: (page: Page) => Promise<void>;
  // Operates the focused element with the keyboard and asserts the result.
  operate: (page: Page, target: Locator) => Promise<void>;
}

// A native <select> changes value from the keyboard by type-ahead (the arrow keys open the
// popup on macOS): type the first letters of the last option.
async function changeNativeSelect(page: Page, select: Locator) {
  const before = await select.inputValue();
  const labels = await select.locator("option").allTextContents();
  const last = labels[labels.length - 1];
  await page.keyboard.type(last.slice(0, 3));
  expect(await select.inputValue()).not.toBe(before);
}

const enterGoesTo = (url: RegExp) => async (page: Page) => {
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(url);
};

const enterOpensListbox = async (page: Page) => {
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toBeHidden();
};

// ⓘ: focus alone opens the definition; it must be readable, and Enter must not break it.
const definitionTip = (testId: string): Probe => ({
  kind: "ⓘ definición",
  locate: (page) => page.getByTestId(`${testId}-trigger`),
  operate: async (page) => {
    const tip = page.getByTestId(testId);
    await expect(tip).toBeVisible();
    expect(((await tip.textContent()) ?? "").trim().length).toBeGreaterThan(10);
    await page.keyboard.press("Enter");
    await expect(tip).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
  },
});

const navLink = (id: string, url: RegExp): Probe => ({
  kind: "menú lateral",
  locate: (page) => page.getByTestId(`nav-item-${id}`),
  operate: (page) => enterGoesTo(url)(page),
});

const rangeSelector: Probe = {
  kind: "rango",
  locate: (page) => page.getByTestId("range-selector"),
  operate: (page) => enterOpensListbox(page),
};

const linkProbe = (kind: string, locate: Probe["locate"], url: RegExp): Probe => ({
  kind,
  locate,
  operate: (page) => enterGoesTo(url)(page),
});

const comboboxProbe = (kind: string, testId: string): Probe => ({
  kind,
  locate: (page) => page.getByTestId(testId),
  operate: (page) => enterOpensListbox(page),
});

const searchField: Probe = {
  kind: "búsqueda",
  locate: (page) => page.getByTestId("users-search"),
  operate: async (page, target) => {
    await page.keyboard.type("ana");
    await expect(target).toHaveValue("ana");
  },
};

const usersListProbes = (): Probe[] => [
  linkProbe("tarjeta de estado", (page) => page.getByTestId("users-state-active"), /activity=active/),
  {
    kind: "chip de filtro",
    locate: (page) => page.getByTestId("users-chip-active"),
    operate: async (page) => {
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/activity=active/);
    },
  },
  searchField,
  comboboxProbe("filtro (etapa)", "users-stage-filter"),
  comboboxProbe("orden", "users-sort"),
  linkProbe("fila de usuaria", (page) => page.getByTestId("users-list").getByRole("link").first(), /user=u1/),
];

const segmentProbes = (): Probe[] => [
  linkProbe("breadcrumb", (page) => page.getByTestId("users-breadcrumb").getByRole("link").first(), /\/admin\/users$/),
  linkProbe("tarjeta de estado", (page) => page.getByTestId("users-state-active"), /activity=active/),
  {
    kind: "chip de filtro",
    locate: (page) => page.getByTestId("users-chip-active"),
    operate: async (page) => {
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/activity=active/);
    },
  },
  searchField,
  comboboxProbe("orden", "users-sort"),
  linkProbe("fila de usuaria", (page) => page.getByTestId("users-list").getByRole("link").first(), /user=u1/),
];

const PROBES: Record<string, Probe[]> = {
  Resumen: [
    navLink("users", /\/admin\/users$/),
    rangeSelector,
    definitionTip("kpi-new-users-definition"),
    linkProbe("KPI navegable", (page) => page.getByTestId("kpi-past-due"), /\/admin\/plans$/),
    linkProbe("fila de atención", (page) => page.getByRole("link", { name: /largo2@/ }).first(), /user=u2/),
    linkProbe("fila de embudo", (page) => page.getByRole("link", { name: /^Activadas/ }), /stage=onboarding_completed/),
    linkProbe("«Ver todas →»", (page) => page.getByTestId("attention-view-all"), /\/admin\/dashboard\/attention$/),
    linkProbe("fila de usuaria reciente", (page) => page.getByTestId("recent-users-section").getByRole("link", { name: /largo5@/ }), /user=u5/),
  ],
  "Requieren atención": [
    navLink("dashboard", /\/admin\/dashboard$/),
    linkProbe("breadcrumb", (page) => page.getByTestId("attention-back"), /\/admin\/dashboard$/),
    definitionTip("attention-kpi-past_due-definition"),
    linkProbe("fila de atención", (page) => page.getByRole("link", { name: /largo2@/ }).first(), /user=u2/),
  ],
  Usuarias: [
    rangeSelector,
    definitionTip("users-funnel-definition"),
    linkProbe("fila de embudo", (page) => page.getByRole("link", { name: /^Onboarding completo/ }), /stage=onboarding_completed/),
    ...usersListProbes(),
    {
      kind: "disclosure (Template)",
      locate: (page) => page.getByTestId("users-template-toggle"),
      operate: async (page, target) => {
        await page.keyboard.press("Enter");
        await expect(target).toHaveAttribute("aria-expanded", "true");
      },
    },
  ],
  "Usuarias · En riesgo": [
    definitionTip("users-segment-kpi-1-definition"),
    ...segmentProbes(),
    {
      kind: "botón «Limpiar»",
      locate: (page) => page.getByTestId("users-clear-filters"),
      operate: async (page) => {
        await page.keyboard.press("Enter");
        await expect(page).not.toHaveURL(/activity=at_risk/);
      },
    },
  ],
  "Usuarias · Sin confirmar": [definitionTip("users-segment-kpi-1-definition"), ...segmentProbes()],
  "Ficha de usuaria": [
    linkProbe("breadcrumb", (page) => page.getByTestId("user-detail-back"), /\/admin\/users$/),
    definitionTip("usage-cycle-definition"),
    {
      kind: "campo de texto",
      locate: (page) => page.getByTestId("user-notify-title"),
      operate: async (page, target) => {
        await page.keyboard.type("Hola");
        await expect(target).toHaveValue("Hola");
      },
    },
    {
      kind: "lista desplegable",
      locate: (page) => page.getByTestId("user-notify-category"),
      operate: (page, target) => changeNativeSelect(page, target),
    },
    {
      kind: "botón «Simular envío»",
      locate: (page) => page.getByTestId("user-notify-simulate"),
      prepare: async (page) => {
        await page.getByTestId("user-notify-title").fill("Hola");
        await page.getByTestId("user-notify-body").fill("Un mensaje de prueba");
      },
      operate: async (page) => {
        const request = page.waitForRequest(
          (req) => req.method() === "POST" && req.url().includes("/admin/notifications/broadcast"),
        );
        await page.keyboard.press("Enter");
        await request;
      },
    },
  ],
  "Registros de ciclo": [
    rangeSelector,
    definitionTip("kpi-cycle-coverage-definition"),
    {
      kind: "disclosure (Desglose diario)",
      locate: (page) => page.getByText("Desglose diario de actividad"),
      operate: async (page, target) => {
        await page.keyboard.press("Enter");
        await expect(target.locator("xpath=ancestor::details")).toHaveAttribute("open", "");
      },
    },
  ],
  Conversaciones: [rangeSelector, definitionTip("kpi-chat-users-definition")],
  Formularios: [
    rangeSelector,
    definitionTip("kpi-forms-completion-definition"),
    {
      kind: "botón «Nuevo formulario»",
      locate: (page) => page.getByTestId("forms-create-button"),
      operate: async (page) => {
        await page.keyboard.press("Enter");
        await expect(page.getByRole("heading", { name: "Nuevo formulario" })).toBeVisible();
      },
    },
    {
      kind: "fila de formulario",
      locate: (page) => page.getByTestId("form-row").first(),
      operate: async (page) => {
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("forms-back-button")).toBeVisible();
      },
    },
  ],
  "Artículos de Aprende": [
    {
      kind: "pestaña",
      locate: (page) => page.getByTestId("content-tab-banners"),
      operate: async (page, target) => {
        await page.keyboard.press("Enter");
        await expect(target).toHaveAttribute("aria-selected", "true");
      },
    },
    definitionTip("kpi-content-readers-definition"),
    {
      kind: "filtro de estado",
      locate: (page) => page.getByTestId("content-status-filter"),
      operate: (page, target) => changeNativeSelect(page, target),
    },
    {
      kind: "botón «Nuevo artículo»",
      locate: (page) => page.getByTestId("content-new-article"),
      operate: async (page) => {
        await page.keyboard.press("Enter");
        await expect(page.getByTestId("new-article-form")).toBeVisible();
      },
    },
    linkProbe("fila de artículo", (page) => page.getByTestId("content-article-row").first(), /\/admin\/content\/a1$/),
  ],
  "Planes y pagos": [
    rangeSelector,
    definitionTip("plans-kpi-mrr-definition"),
    {
      kind: "pestaña",
      locate: (page) => page.getByTestId("tab-plans"),
      operate: async (page) => {
        // Roving tabindex: Tab lands on the active tab, arrows move and select.
        await page.keyboard.press("ArrowRight");
        await expect(page.getByTestId("tab-discounts")).toHaveAttribute("aria-selected", "true");
      },
    },
    {
      kind: "botón «Crear plan»",
      locate: (page) => page.getByTestId("plans-create-button"),
      operate: async (page) => {
        await page.keyboard.press("Enter");
        await expect(page.getByRole("dialog")).toBeVisible();
      },
    },
    {
      kind: "fila editable",
      locate: (page) => page.getByTestId("plan-edit-plan-1"),
      operate: async (page) => {
        await page.keyboard.press("Enter");
        await expect(page.getByRole("dialog")).toBeVisible();
      },
    },
  ],
};

function screenByName(name: string): AdminScreen {
  const screen = ADMIN_SCREENS.find((candidate) => candidate.name === name);
  if (!screen) throw new Error(`Unknown screen ${name}`);
  return screen;
}

test.use({ viewport: { width: 1440, height: 900 } });

for (const [screenName, probes] of Object.entries(PROBES)) {
  test.describe(`Teclado — ${screenName}`, () => {
    for (const probe of probes) {
      test(`${probe.kind}: alcanzable con Tab, foco visible y se opera con teclado`, async ({ page }) => {
        await openAdminScreen(page, screenByName(screenName));
        await probe.prepare?.(page);
        const target = probe.locate(page);
        await expect(target).toBeVisible();

        await tabTo(page, target);

        const indicator = await readFocusIndicator(target);
        expect(indicator.focusVisible, "el foco por teclado activa :focus-visible").toBe(true);
        expect(indicator.kind, "indicador de foco (outline o ring)").not.toBe("none");
        expect(indicator.width, "ancho del indicador de foco").toBeGreaterThan(0);
        expect(indicator.contrast, "contraste del indicador contra su fondo (>= 3:1)").toBeGreaterThanOrEqual(3);

        await probe.operate(page, target);
      });
    }
  });
}

// The three shells: the sidebar is covered above; the rail (md) and the tab bar (<md) are
// different elements and need their own check.
const SHELLS = [
  { name: "rail 768", viewport: { width: 768, height: 1024 }, testId: "nav-item-users" },
  { name: "tab bar 375", viewport: { width: 375, height: 812 }, testId: "tab-item-users" },
];

for (const shell of SHELLS) {
  test.describe(`Teclado — ${shell.name}`, () => {
    test.use({ viewport: shell.viewport });

    test("ítem de navegación: alcanzable, foco visible y Enter navega", async ({ page }) => {
      await openAdminScreen(page, screenByName("Resumen"));
      const target = page.getByTestId(shell.testId);
      await tabTo(page, target);
      const indicator = await readFocusIndicator(target);
      expect(indicator.kind).not.toBe("none");
      expect(indicator.width).toBeGreaterThan(0);
      expect(indicator.contrast).toBeGreaterThanOrEqual(3);
      await enterGoesTo(/\/admin\/users$/)(page);
    });
  });
}

test.describe("Teclado — cierre de sesión", () => {
  test("botón del menú lateral: alcanzable, foco visible y Enter cierra la sesión", async ({ page }) => {
    await openAdminScreen(page, screenByName("Resumen"));
    const target = page.getByTestId("logout-button");
    await tabTo(page, target);
    const indicator = await readFocusIndicator(target);
    expect(indicator.kind).not.toBe("none");
    expect(indicator.width).toBeGreaterThan(0);
    expect(indicator.contrast).toBeGreaterThanOrEqual(3);
    await enterGoesTo(/\/admin$/)(page);
  });
});
