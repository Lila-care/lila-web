import { ReactNode } from "react";
import { cn } from "@lila-care/design-system";

interface AdminPanelProps {
  id: string;
  title: string;
  // For a panel that is just a table: the title stays for screen readers only.
  titleHidden?: boolean;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  testId: string;
  children: ReactNode;
}

// Figma "glass" panel: translucent white over the page glow, radius 20.
export function AdminPanel({
  id,
  title,
  titleHidden = false,
  subtitle,
  action,
  className,
  testId,
  children,
}: AdminPanelProps) {
  const titleId = `${id}-title`;
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "flex min-w-0 flex-col rounded-[20px] border border-glass-border bg-glass-surface px-4 backdrop-blur-[14px] md:px-6",
        className,
      )}
      data-testid={testId}
    >
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3",
          titleHidden && "sr-only",
        )}
      >
        <div className="flex min-w-0 flex-col">
          <h2 id={titleId} className="type-admin-heading text-brand-dark">
            {title}
          </h2>
          {subtitle && (
            <p className="type-admin-caption text-text-muted">{subtitle}</p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
