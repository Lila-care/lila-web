import { formatPercent } from "@/Admin/dashboardFormat";

interface CohortCellProps {
  // Share that came back (0..1). Intensity of the cell grows with it.
  ratio: number;
  testId: string;
}

// The Figma sample ("40 %") is the fully saturated plum, so the scale tops out at 40 %: a
// cohort that retains 40 % or more gets the full fill, lower shares get proportionally less.
const FULL_INTENSITY_RATIO = 0.4;
// From half intensity the fill is dark enough to need the on-brand (white) text.
const DARK_TEXT_INTENSITY = 0.5;

// Figma Celda/Cohorte (1212:3): 88x36, radius 6, informative (no hover, no link). The fill is
// brand-primary mixed into the muted surface by the ratio, so no color is hard-coded.
export function CohortCell({ ratio, testId }: CohortCellProps) {
  const clamped = Math.min(Math.max(ratio, 0), 1);
  const intensity = Math.min(clamped / FULL_INTENSITY_RATIO, 1);
  return (
    <span
      className={`type-label-md flex h-9 w-22 cursor-default items-center justify-center rounded-[6px] tabular-nums ${
        intensity >= DARK_TEXT_INTENSITY ? "text-text-on-brand" : "text-text-primary"
      }`}
      style={{
        backgroundColor: `color-mix(in srgb, var(--brand-primary) ${Math.round(intensity * 100)}%, var(--surface-muted))`,
      }}
      data-testid={testId}
    >
      {formatPercent(clamped)}
    </span>
  );
}
