import type { ReactNode } from "react";

interface SummarySectionProps {
  id: string;
  title: string;
  subtitle?: string;
  testId: string;
  children: ReactNode;
}

// A titled block of the Resumen (Figma 1213:14): Poppins title + muted subtitle + content.
export function SummarySection({
  id,
  title,
  subtitle,
  testId,
  children,
}: SummarySectionProps) {
  return (
    <section
      aria-labelledby={id}
      data-testid={testId}
      className="flex min-w-0 flex-col gap-4"
    >
      <div className="flex flex-col gap-0.5">
        <h2
          id={id}
          className="font-[Poppins] text-lg leading-7 font-semibold text-brand-dark"
        >
          {title}
        </h2>
        {subtitle && (
          <p className="type-body-sm text-text-secondary">{subtitle}</p>
        )}
      </div>
      {children}
    </section>
  );
}

interface SummaryCardProps {
  id: string;
  title: string;
  subtitle?: string;
  // Right-aligned text next to the title ("12 en total").
  aside?: ReactNode;
  testId: string;
  className?: string;
  children: ReactNode;
}

// White card holding one panel of the Resumen (chart, list, funnel).
export function SummaryCard({
  id,
  title,
  subtitle,
  aside,
  testId,
  className = "",
  children,
}: SummaryCardProps) {
  return (
    <section
      aria-labelledby={id}
      data-testid={testId}
      className={`flex min-w-0 flex-col gap-4 rounded-2xl bg-surface-default p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h3
            id={id}
            className="font-[Poppins] text-base leading-6 font-semibold text-brand-dark"
          >
            {title}
          </h3>
          {subtitle && (
            <p className="type-body-sm text-text-secondary">{subtitle}</p>
          )}
        </div>
        {aside && <div className="shrink-0">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

// Two panels side by side from `xl` (Figma 1219:667 / 1219:1064: ~60/40), each keeping its own
// height; stacked below.
export const CHART_ROW_CLASS =
  "grid min-w-0 items-start gap-6 xl:grid-cols-[3fr_2fr]";

// Row of KPIs plus a fourth card of its own width (Hábito de registro, Uso del chat).
export const KPI_ROW_CLASS =
  "grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 xl:grid-cols-[repeat(3,minmax(0,1fr))_17.5rem]";
