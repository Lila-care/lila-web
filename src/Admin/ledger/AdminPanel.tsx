import { ReactNode } from "react";
import { cn } from "@lila-care/design-system";
import { GLASS_PANEL_CLASS } from "@/Admin/ledger/glass";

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
        GLASS_PANEL_CLASS,
        "flex min-w-0 flex-col px-4 md:px-6",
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
