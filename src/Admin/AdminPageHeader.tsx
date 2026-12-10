import type { ReactNode } from "react";

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  // Right-hand slot (range selector, primary action). Wraps under the title on narrow screens.
  actions?: ReactNode;
  // Pages own an h1; "h2" is for a header rendered inside a page that already has one.
  headingLevel?: "h1" | "h2";
  // Makes the title a programmatic focus target (a side panel returns focus here when the
  // control that opened it is gone).
  titleId?: string;
}

// Shared page header of the v2 admin (Figma 1213:14): Poppins SemiBold 24 title, optional
// 13px subtitle, actions on the right. Each screen adopts it in its own ticket.
export function AdminPageHeader({
  title,
  subtitle,
  actions,
  headingLevel: Heading = "h1",
  titleId,
}: AdminPageHeaderProps) {
  return (
    <header
      className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3"
      data-testid="admin-page-header"
    >
      <div className="flex min-w-0 flex-col gap-1">
        <Heading
          id={titleId}
          tabIndex={titleId ? -1 : undefined}
          className="font-[Poppins] text-2xl leading-8 font-semibold break-words text-brand-dark focus:outline-none"
        >
          {title}
        </Heading>
        {subtitle && (
          <p className="type-body-md text-text-secondary">{subtitle}</p>
        )}
      </div>
      {actions && <div className="min-w-0 shrink-0">{actions}</div>}
    </header>
  );
}
