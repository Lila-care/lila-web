import { ReactNode } from "react";
import { cn } from "@lila-care/design-system";

// Tables are a grid from `xl` (column templates in adminColumns.ts, shared by header and
// rows) and a stacked list below it.
export function AdminTableHeader({
  columnsClass,
  children,
}: {
  columnsClass: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "type-admin-caption hidden items-center gap-4 rounded-lg bg-surface-subtle px-3 py-2.5 text-center text-text-secondary xl:grid",
        columnsClass,
      )}
    >
      {children}
    </div>
  );
}

export interface StackedRowContent {
  title: string;
  aside: ReactNode;
  summary: ReactNode;
}

export function StackedRow({ title, aside, summary }: StackedRowContent) {
  return (
    <span className="flex w-full min-w-0 flex-col gap-1 px-1 py-3 text-left xl:hidden">
      <span className="flex items-baseline justify-between gap-3">
        <span className="type-admin-label min-w-0 break-words text-text-primary">
          {title}
        </span>
        <span className="type-admin-body shrink-0 text-text-primary">
          {aside}
        </span>
      </span>
      <span className="type-admin-body flex flex-wrap items-center gap-x-3 gap-y-1 text-text-secondary">
        {summary}
      </span>
    </span>
  );
}
