import { Link } from "wouter";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import { NAV_ROW_STATE_CLASS } from "@/Admin/ledger/navigableStyles";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

interface AttentionNavRowProps {
  email: string;
  reason: string;
  status: StatusVariant;
  // Relative time ("hace 3 d").
  when: string;
  // The user's record, with the reason as context.
  href: string;
  testId: string;
  // Dev catalog only: render the hover state statically.
  previewHover?: boolean;
}

// Figma Fila/Atención (1212:3): status dot, email over the reason, relative time, chevron.
// Navigable: leads to the user's record keeping the reason as context.
export function AttentionNavRow({
  email,
  reason,
  status,
  when,
  href,
  testId,
  previewHover = false,
}: AttentionNavRowProps) {
  return (
    <li data-testid={testId}>
      <Link
        href={href}
        data-preview={previewHover ? "hover" : undefined}
        className={`flex min-h-14.25 items-center gap-3 px-3 py-2 ${NAV_ROW_STATE_CLASS}`}
      >
        <StatusDot variant={status} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="type-body-md truncate font-medium text-text-primary">
            {email}
          </span>
          <span className="type-body-sm min-w-0 text-text-secondary">
            {reason}
          </span>
        </span>
        <span className="type-body-sm shrink-0 text-text-secondary">{when}</span>
        <NavChevron />
      </Link>
    </li>
  );
}
