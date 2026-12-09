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
