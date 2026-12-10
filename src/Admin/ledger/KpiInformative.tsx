import { ReactNode } from "react";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";

export type TrendDirection = "up" | "down";

interface KpiInformativeProps {
  label: string;
  // Explains the metric; shown by the ⓘ on hover and keyboard focus.
  definition: string;
  value: ReactNode;
  trend?: { direction: TrendDirection; text: string };
  note?: ReactNode;
  // The backend has no previous-period value: say so instead of drawing a delta.
  variationUnavailable?: boolean;
  testId: string;
}

// Figma KPI/Informativo (1212:3): no background, no border, no chevron, no hover — it is only
// read. The ⓘ is the single interactive element and it explains the metric.
export function KpiInformative({
  label,
  definition,
  value,
  trend,
  note,
  variationUnavailable = false,
  testId,
}: KpiInformativeProps) {
  return (
    <div
      className="flex w-55 max-w-full cursor-default flex-col gap-1.5"
      data-testid={testId}
    >
      <div className="relative flex items-center gap-1.5">
        <span className="type-label-md text-text-secondary">{label}</span>
        <DefinitionTip
          label={`¿Qué es ${label}?`}
          testId={`${testId}-definition`}
          placement="block"
        >
          {definition}
        </DefinitionTip>
      </div>
      <span
        className="type-kpi-value text-brand-dark"
        data-testid={`${testId}-value`}
      >
        {value}
      </span>
      {trend && (
        <span className="type-body-sm text-text-secondary">
          <span aria-hidden="true">{trend.direction === "up" ? "▲" : "▼"} </span>
          <span className="sr-only">
            {trend.direction === "up" ? "Sube " : "Baja "}
          </span>
          {trend.text}
        </span>
      )}
      {variationUnavailable && (
        <span
          className="type-body-sm text-text-muted"
          data-testid={`${testId}-variation-missing`}
        >
          vs. periodo anterior: No disponible aún
        </span>
      )}
      {note && (
        <div className="type-body-sm flex flex-col text-text-muted">{note}</div>
      )}
    </div>
  );
}
