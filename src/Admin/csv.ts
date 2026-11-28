// Cells a spreadsheet would evaluate as a formula (OWASP CSV injection).
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function toCell(value: string | number): string {
  const text = String(value);
  const safe =
    typeof value === "string" && FORMULA_PREFIX.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsv(
  headers: string[],
  rows: (string | number)[][],
): string {
  return [headers, ...rows]
    .map((row) => row.map(toCell).join(","))
    .join("\r\n");
}

export function downloadCsv(filename: string, content: string): void {
  // The BOM makes Excel read the file as UTF-8 (accents).
  const blob = new Blob(["﻿", content], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
