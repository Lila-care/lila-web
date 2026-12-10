import type { ReactNode } from "react";
import { Link } from "wouter";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import { STATUS_LABELS, type StatusVariant } from "@/Admin/ledger/statusVariants";

interface KpiNavigableProps {
  status: StatusVariant;
  // Overrides the status name when the card counts a group ("Pagos vencidos").
  label?: string;
  value: ReactNode;
  description: string;
  // Where the card leads, written out ("Ver usuarios").
  destinationLabel: string;
  // null = there is nowhere to go (the filter or the count is not available): the card is then
  // a plain box, without chevron, destination or hover.
  href: string | null;
  testId: string;
  // Fills its grid column instead of the 204px of the component spec (the Resumen uses 288px).
  fluid?: boolean;
  // The list below is already showing this card (Figma 03*: brand border + fill, "Viendo esta
  // lista ✓"). `dimmed` fades the other cards of the row while one is selected.
  selected?: boolean;
  dimmed?: boolean;
  // More air above the destination line (the 156px cards of the Usuarias frames).
  roomy?: boolean;
  // Dev catalog only: render the hover state statically.
  previewHover?: boolean;
}

const BOX_CLASS = "flex max-w-full flex-col gap-1.5 rounded-xl border px-5 py-4";

// Figma KPI/Navegable (1212:3): visible border + chevron + destination text; hover/focus adds
// the brand border and an elevation. The whole card is one <a>. Colors sit on inner spans
// (index.css has an unlayered `a:hover { color }`).
export function KpiNavigable({
  status,
  label,
  value,
  description,
  destinationLabel,
  href,
  testId,
  fluid = false,
  selected = false,
  dimmed = false,
  roomy = false,
  previewHover = false,
}: KpiNavigableProps) {
  const widthClass = fluid ? "w-full" : "w-51";
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="type-body-md flex min-w-0 items-center gap-2 leading-5! text-text-primary">
          <StatusDot variant={status} />
          {label ?? STATUS_LABELS[status]}
        </span>
        {href !== null && <NavChevron />}
      </span>
      <span className="type-kpi-value text-brand-dark">{value}</span>
      <span className="type-body-sm mt-1 leading-3.75! text-text-muted">{description}</span>
      {href !== null && (
        <span
          className={`type-body-sm ${roomy ? "mt-3" : "mt-1"} text-brand-primary`}
          data-testid={`${testId}-destination`}
        >
          {selected ? "Viendo esta lista ✓" : `${destinationLabel} →`}
        </span>
      )}
    </>
  );

  if (href === null) {
    return (
      <div
        className={`${BOX_CLASS} ${widthClass} cursor-default border-border-default bg-surface-default ${dimmed ? "opacity-60" : ""}`}
        data-testid={testId}
      >
        {body}
      </div>
    );
  }

  const stateClass = selected
    ? "border-brand-primary bg-surface-brand-light shadow-stat"
    : "border-border-default bg-surface-default";
  return (
    <Link
      href={href}
      aria-current={selected ? "true" : undefined}
      data-preview={previewHover ? "hover" : undefined}
      className={`group ${BOX_CLASS} ${widthClass} ${stateClass} ${dimmed ? "opacity-60 hover:opacity-100 focus-visible:opacity-100" : ""} transition-shadow data-[preview=hover]:border-brand-primary data-[preview=hover]:shadow-stat hover:border-brand-primary hover:shadow-stat focus-visible:border-brand-primary focus-visible:shadow-stat focus-visible:outline-2 focus-visible:outline-teal-700`}
      data-testid={testId}
    >
      {body}
    </Link>
  );
}
