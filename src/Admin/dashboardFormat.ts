// `dateStr` is either a date-only string ("2026-08-09", from `byDay` entries) or a full ISO
// timestamp ("2026-08-09T10:00:00Z", from `lastActivityAt`) — only date-only strings need the
// local-midnight suffix to avoid UTC-vs-local day drift; a timestamp already has its own time.
function toLocalDate(dateStr: string): Date {
  return new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
}

export function formatDateLong(dateStr: string): string {
  return toLocalDate(dateStr).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// COP has no minor unit in everyday display (Wompi, the only payment gateway integrated,
// settles in Colombian pesos — see CLAUDE.md env section) — `maximumFractionDigits: 0` avoids
// a stray ",00" on every value.
const CURRENCY_FORMATTER = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export function formatCurrency(cents: number): string {
  return CURRENCY_FORMATTER.format(cents / 100);
}

const COUNT_FORMATTER = new Intl.NumberFormat("es-CO");

export function formatCount(value: number): string {
  return COUNT_FORMATTER.format(value);
}

// Ledger spec (Figma 304:9) writes percentages French/Spanish-style with a space before the
// sign ("83 %"). Non-breaking so a narrow column never wraps the sign onto its own line.
export function formatPercent(ratio: number): string {
  return `${Math.round(ratio * 100)}\u00a0%`;
}

// Share of `part` over `total` as a 0..1 ratio — 0 when there is no total, so a breakdown with
// no subscribers renders empty bars instead of NaN widths.
export function toRatio(part: number, total: number): number {
  return total > 0 ? part / total : 0;
}

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const MONTH_MS = 30 * DAY_MS;

// `dateStr` is `lastActivityAt` from the BE contract: a full ISO timestamp, or `null` for an
// account with no recorded activity.
export function formatLastActivity(dateStr: string | null): string {
  if (!dateStr) return "—";

  const diffMs = Date.now() - new Date(dateStr).getTime();
  if (diffMs < MINUTE_MS) return "hace un momento";
  if (diffMs < HOUR_MS) return `hace ${Math.floor(diffMs / MINUTE_MS)} min`;
  if (diffMs < DAY_MS) return `hace ${Math.floor(diffMs / HOUR_MS)} h`;
  if (diffMs < MONTH_MS) {
    const days = Math.floor(diffMs / DAY_MS);
    return days === 1 ? "ayer" : `hace ${days} d`;
  }
  const months = Math.floor(diffMs / MONTH_MS);
  return months === 1 ? "hace 1 mes" : `hace ${months} meses`;
}

// "12 sep" / "7 oct · 09:16" for user timestamps (createdAt, milestones). Rendered in Bogotá
// time whatever the admin's browser timezone is — same rule as the dashboard ranges.
const BOGOTA_PARTS_FORMATTER = new Intl.DateTimeFormat("es-CO", {
  timeZone: "America/Bogota",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function bogotaParts(isoString: string): Record<string, string> {
  const parts: Record<string, string> = {};
  for (const part of BOGOTA_PARTS_FORMATTER.formatToParts(
    new Date(isoString),
  )) {
    parts[part.type] = part.value;
  }
  return parts;
}

export function formatShortDate(isoString: string): string {
  const { day, month } = bogotaParts(isoString);
  return `${day} ${month.replace(".", "").slice(0, 3)}`;
}

export function formatShortDateTime(isoString: string): string {
  const { hour, minute } = bogotaParts(isoString);
  return `${formatShortDate(isoString)} · ${hour}:${minute}`;
}

const MILLION = 1_000_000;
const MILLIONS_FORMATTER = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// "$ 0,9 M" for chart labels; amounts too small to read in millions stay in pesos.
export function formatCompactCurrency(cents: number): string {
  const pesos = cents / 100;
  if (pesos < MILLION / 10) return formatCurrency(cents);
  return `$\u00a0${MILLIONS_FORMATTER.format(pesos / MILLION)}\u00a0M`;
}
