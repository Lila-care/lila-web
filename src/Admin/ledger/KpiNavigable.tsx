import { Link } from "wouter";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import { STATUS_LABELS, type StatusVariant } from "@/Admin/ledger/statusVariants";

interface KpiNavigableProps {
  status: StatusVariant;
  // Overrides the status name when the card counts a group ("Pagos vencidos").
  label?: string;
  value: string;
  description: string;
  // Where the card leads, written out ("Ver usuarios").
  destinationLabel: string;
  href: string;
  testId: string;
  // Fills its grid column instead of the 204px of the component spec (the Resumen uses 288px).
  fluid?: boolean;
  // Dev catalog only: render the hover state statically.
  previewHover?: boolean;
}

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
  previewHover = false,
}: KpiNavigableProps) {
  return (
    <Link
      href={href}
      data-preview={previewHover ? "hover" : undefined}
      className={`group flex max-w-full flex-col ${fluid ? "w-full" : "w-51"} gap-1.5 rounded-xl border border-border-default bg-surface-default px-5 py-4 transition-shadow data-[preview=hover]:border-brand-primary data-[preview=hover]:shadow-stat hover:border-brand-primary hover:shadow-stat focus-visible:border-brand-primary focus-visible:shadow-stat focus-visible:outline-2 focus-visible:outline-teal-700`}
      data-testid={testId}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="type-body-md flex min-w-0 items-center gap-2 leading-5! text-text-primary">
          <StatusDot variant={status} />
          {label ?? STATUS_LABELS[status]}
        </span>
        <NavChevron />
      </span>
      <span className="type-kpi-value text-brand-dark">{value}</span>
      <span className="type-body-sm mt-1 leading-3.75! text-text-muted">{description}</span>
      <span
        className="type-body-sm mt-1 text-brand-primary"
        data-testid={`${testId}-destination`}
      >
        {destinationLabel} →
      </span>
    </Link>
  );
}
