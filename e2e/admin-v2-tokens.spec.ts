import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// KAN-232 AC-4 — colors. The redesigned admin paints only with design tokens: no hex, no
// rgb()/hsl() and no raw Tailwind palette classes (gray-500, amber-50, ...) in its source,
// outside the token file and the explicit exceptions below. It reads the source directly
// (no browser, no dependency), so it runs the same on any machine.

const ROOT = process.cwd();
const ADMIN_DIR = join(ROOT, "src/Admin");
// The only file of src/components the admin imports (ArticlePreview / the block editor).
const SHARED_FILES = ["src/components/ContentBlocks.tsx"];
const TOKEN_FILE = "src/Admin/ledger/ledger-tokens.css";
const SCANNED_EXTENSIONS = [".ts", ".tsx", ".css", ".html"];

type Kind = "hex" | "color-function" | "palette-class";

interface Exception {
  kinds: Kind[];
  reason: string;
}

// Every exception needs a reason, and the test below fails if one stops being needed.
const EXCEPTIONS: Record<string, Exception> = {
  "src/Admin/ArticlePreview.tsx": {
    kinds: ["hex"],
    reason:
      "Preexisting. The preview imitates the palette of the reader app (cream #FAF6F0, ink #3D2B50, " +
      "accent #9B72C8) so the editor sees the article as the user will: it must NOT follow the admin tokens.",
  },
  "src/components/ContentBlocks.tsx": {
    kinds: ["hex", "palette-class"],
    reason:
      "Preexisting reader-app component (hex + amber callout), reused by ArticlePreview to render the " +
      "blocks exactly as the app does. Belongs to the consumer app palette, not to the admin redesign.",
  },
  "src/Admin/Login.tsx": {
    kinds: ["palette-class"],
    reason:
      "Preexisting access screen (/admin). Not part of any frame of the redesign (KAN-219 maps 12 " +
      "screens, none of them the login); needs its own design pass.",
  },
  "src/Admin/ChangePassword.tsx": {
    kinds: ["palette-class"],
    reason: "Preexisting access screen (/admin/change-password), outside the frames of the redesign.",
  },
  "src/Admin/AuthCallback.tsx": {
    kinds: ["palette-class"],
    reason: "Preexisting OAuth callback error text (/auth/callback), outside the frames of the redesign.",
  },
};

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g;
const COLOR_FUNCTION = /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/g;
const PALETTES =
  "gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const UTILITIES =
  "text|bg|border(?:-[xytrbl])?|ring(?:-offset)?|outline|fill|stroke|from|to|via|divide|decoration|accent|caret|shadow|placeholder";
const PALETTE_CLASS = new RegExp(
  `(?<![\\w-])(?:${UTILITIES})-(?:${PALETTES})-\\d{2,3}(?:/\\d+)?(?![\\w-])`,
  "g",
);
// `teal-500` / `teal-700` look like Tailwind palette steps but are the ledger's own tokens
// (`--color-teal-500/700` in ledger-tokens.css): the test below proves they are defined there.
const LEDGER_TEAL = /-teal-(?:500|700)(?![\w-])/;

interface Finding {
  file: string;
  line: number;
  kind: Kind;
  match: string;
}

// Comments may legitimately quote a value ("was #fff"); only code is judged.
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\w"'`])\/\/.*$/gm, (_, lead: string) => lead);
}

function findColorViolations(file: string, source: string): Finding[] {
  const findings: Finding[] = [];
  const lines = stripComments(source).split("\n");
  lines.forEach((text, index) => {
    const scan = (pattern: RegExp, kind: Kind) => {
      for (const match of text.matchAll(pattern)) {
        if (kind === "palette-class" && LEDGER_TEAL.test(match[0])) continue;
        findings.push({ file, line: index + 1, kind, match: match[0] });
      }
    };
    scan(HEX, "hex");
    scan(COLOR_FUNCTION, "color-function");
    scan(PALETTE_CLASS, "palette-class");
  });
  return findings;
}

function listFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return listFiles(path);
    return SCANNED_EXTENSIONS.some((ext) => path.endsWith(ext)) ? [path] : [];
  });
}

function scanSources(): Finding[] {
  const files = [...listFiles(ADMIN_DIR), ...SHARED_FILES.map((file) => join(ROOT, file))];
  return files
    .map((path) => relative(ROOT, path))
    .filter((file) => file !== TOKEN_FILE)
    .flatMap((file) => findColorViolations(file, readFileSync(join(ROOT, file), "utf8")));
}

test.describe("Colores del admin — sólo tokens (AC-4)", () => {
  test("el detector reconoce lo que debe (y deja pasar los tokens)", () => {
    const sample = [
      'const a = "#fff"; const b = "#aabbcc"; const c = "#aabbccdd"; const d = "#abcd";',
      'style={{ color: "rgb(1, 2, 3)", background: "rgba(0,0,0,.5)", border: "hsl(10 20% 30%)" }}',
      'className="text-gray-500 hover:bg-red-100 border-amber-300 ring-blue-600/50 bg-[#FAF6F0]"',
      'className="text-text-primary bg-surface-warm outline-teal-700 text-teal-500 border-border-default"',
      '<a href="#main" id="#section">x</a> // was #fff and text-gray-500',
      "/* old: rgb(0,0,0) */",
    ].join("\n");
    const found = findColorViolations("sample.tsx", sample).map((f) => `${f.kind}:${f.match}`);
    expect(found).toEqual([
      "hex:#fff",
      "hex:#aabbcc",
      "hex:#aabbccdd",
      "hex:#abcd",
      "color-function:rgb(",
      "color-function:rgba(",
      "color-function:hsl(",
      "hex:#FAF6F0",
      "palette-class:text-gray-500",
      "palette-class:bg-red-100",
      "palette-class:border-amber-300",
      "palette-class:ring-blue-600/50",
    ]);
  });

  test("los tokens teal-500 y teal-700 que el admin usa están definidos en ledger-tokens.css", () => {
    const tokens = readFileSync(join(ROOT, TOKEN_FILE), "utf8");
    expect(tokens).toMatch(/--color-teal-500:\s*var\(--teal-500\)/);
    expect(tokens).toMatch(/--color-teal-700:\s*var\(--teal-700\)/);
  });

  test("ningún archivo de src/Admin (ni ContentBlocks) pinta con hex, rgb()/hsl() o paleta cruda de Tailwind fuera de las excepciones", () => {
    const violations = scanSources().filter((finding) => {
      const exception = EXCEPTIONS[finding.file];
      return !exception || !exception.kinds.includes(finding.kind);
    });
    const report = violations.map(
      (f) => `${f.file}:${f.line} ${f.kind} «${f.match}»`,
    );
    expect(report, "usá un token (ledger-tokens.css o @lila-care/design-system) en su lugar").toEqual([]);
  });

  test("cada excepción sigue haciendo falta, está justificada y apunta a un archivo que existe", () => {
    const findings = scanSources();
    for (const [file, exception] of Object.entries(EXCEPTIONS)) {
      expect(exception.reason.length, `${file} necesita un motivo`).toBeGreaterThan(30);
      expect(statSync(join(ROOT, file)).isFile(), `${file} existe`).toBe(true);
      for (const kind of exception.kinds) {
        const stillUsed = findings.some((f) => f.file === file && f.kind === kind);
        expect(stillUsed, `${file}: la excepción «${kind}» ya no se usa, quitala de la lista`).toBe(true);
      }
    }
  });
});
