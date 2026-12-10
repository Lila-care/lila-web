import { test, expect, type Page } from "@playwright/test";
import { ADMIN_SCREENS, openAdminScreen } from "./support/adminV2Mocks";

// KAN-232 AC-1 — responsive across the whole redesigned admin: every screen, populated with
// data, at 1440 / 1280 / 768 / 375 px. Two checks: (1) the document never scrolls
// horizontally, (2) nothing clipped or poking out of the shell (sidebar / rail / tab bar) or
// of a KPI card.

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 768, height: 1024 },
  { width: 375, height: 812 },
];

// Roots whose text must stay whole: the shell and every KPI (informative or navigable).
const ROOT_SELECTOR = [
  '[data-testid="admin-sidebar"]',
  '[data-testid="admin-tab-bar"]',
  '[data-testid^="kpi-"]',
  '[data-testid*="-kpi-"]',
  '[data-testid^="users-state-"]',
].join(",");

interface Clipped {
  root: string;
  element: string;
  reason: string;
}

// Inside the browser: for each root, an element is a problem if it hides its own overflow
// (overflow != visible and scrollWidth > clientWidth: truncated/clipped text) or if its text
// glyphs end beyond the root's edges. Visually hidden nodes (sr-only,
// visibility:hidden tooltips) are not user-visible text and are skipped.
async function findClippedText(page: Page): Promise<Clipped[]> {
  return page.evaluate((rootSelector) => {
    const found: { root: string; element: string; reason: string }[] = [];
    const describe = (el: Element) =>
      el.getAttribute("data-testid") ?? `${el.tagName.toLowerCase()}.${el.className}`.slice(0, 80);
    const visible = (el: Element) => {
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return (
        style.visibility !== "hidden" &&
        style.display !== "none" &&
        rect.width > 1 &&
        rect.height > 1
      );
    };
    for (const root of document.querySelectorAll(rootSelector)) {
      if (!visible(root)) continue;
      const rootRect = root.getBoundingClientRect();
      for (const el of root.querySelectorAll("*")) {
        if (!visible(el)) continue;
        const style = getComputedStyle(el);
        const hidesOverflow = style.overflowX !== "visible";
        if (hidesOverflow && el.scrollWidth > el.clientWidth + 1) {
          found.push({ root: describe(root), element: describe(el), reason: "overflow clipped" });
        }
        // Measure the glyphs (a Range over the text nodes), not the element box: a box with
        // horizontal padding can stick out of the root while its text still fits.
        const range = document.createRange();
        for (const node of Array.from(el.childNodes)) {
          if (node.nodeType !== Node.TEXT_NODE || (node.textContent ?? "").trim() === "") continue;
          range.selectNodeContents(node);
          const text = range.getBoundingClientRect();
          if (text.right > rootRect.right + 1 || text.left < rootRect.left - 1) {
            found.push({ root: describe(root), element: describe(el), reason: "text beyond root" });
            break;
          }
        }
      }
    }
    return found;
  }, ROOT_SELECTOR);
}

for (const viewport of VIEWPORTS) {
  test.describe(`Admin v2 responsive — ${viewport.width}px`, () => {
    test.use({ viewport });

    for (const screen of ADMIN_SCREENS) {
      test(`${screen.name}: sin desborde horizontal ni texto cortado`, async ({ page }) => {
        await openAdminScreen(page, screen);

        const overflow = await page.evaluate(() => ({
          scroll: document.documentElement.scrollWidth,
          client: document.documentElement.clientWidth,
        }));
        expect(overflow.scroll, `${screen.path} scrollWidth`).toBeLessThanOrEqual(overflow.client);

        expect(await findClippedText(page), `${screen.path} texto cortado`).toEqual([]);
      });
    }
  });
}
