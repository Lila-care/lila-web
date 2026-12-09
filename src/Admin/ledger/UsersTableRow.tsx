import { Link } from "wouter";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { StatusBadge } from "@/Admin/ledger/StatusBadge";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import { StepDashes } from "@/Admin/ledger/StepDashes";
import { NAV_ROW_STATE_CLASS } from "@/Admin/ledger/navigableStyles";
import {
  USERS_TABLE_COLUMNS,
  USERS_TABLE_MIN_WIDTH,
} from "@/Admin/ledger/ledgerColumns";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

interface UsersTableRowProps {
  email: string;
  // Second line under the email ("Premium · desde el 5 oct").
  subtitle: string;
  status: StatusVariant;
  onboardingDone: number;
  onboardingTotal: number;
  // Text next to the dashes; defaults to "<done> de <total>".
  onboardingLabel?: string;
  // null = the backend has no value: shown as a dash.
  adherence: string | null;
  lastActivity: string | null;
  // Pending contact shows an amber dot + the label; null = no data (dash).
  contactPending: string | null;
  href: string;
  testId: string;
  // Dev catalog only: render the hover state statically.
  previewHover?: boolean;
}

// Figma Tabla/Fila usuaria (1212:3): email over subtitle | badge | step dashes | adherence |
// last activity | contact | chevron. One <a> per row (never onClick on a <tr>/<div>), so it
// is a div grid rather than a <table>.
export function UsersTableRow({
  email,
  subtitle,
  status,
  onboardingDone,
  onboardingTotal,
  onboardingLabel,
  adherence,
  lastActivity,
  contactPending,
  href,
  testId,
  previewHover = false,
}: UsersTableRowProps) {
  return (
    <li className="relative border-b border-border-default last:border-b-0" data-testid={testId}>
      <Link
        href={href}
        data-preview={previewHover ? "hover" : undefined}
        className={`grid ${USERS_TABLE_COLUMNS} ${USERS_TABLE_MIN_WIDTH} h-15 items-center px-4 ${NAV_ROW_STATE_CLASS}`}
      >
        <span className="flex min-w-0 flex-col">
          <span className="type-body-md truncate font-medium text-text-primary">
            {email}
          </span>
          <span className="type-body-sm truncate text-text-muted">
            {subtitle}
          </span>
        </span>
        <span className="flex min-w-0">
          <span className="sr-only">Estado: </span>
          <StatusBadge variant={status} />
        </span>
        <span className="flex min-w-0">
          <span className="sr-only">Onboarding: </span>
          <StepDashes
            done={onboardingDone}
            total={onboardingTotal}
            label={onboardingLabel}
          />
        </span>
        <span className="type-body-sm text-text-secondary">
          <span className="sr-only">Adherencia: </span>
          {adherence ?? <MissingValue />}
        </span>
        <span className="type-body-sm text-text-secondary">
          <span className="sr-only">Última actividad: </span>
          {lastActivity ?? <MissingValue />}
        </span>
        <span className="type-body-sm flex items-center gap-2 text-text-secondary">
          <span className="sr-only">Contacto: </span>
          {contactPending ? (
            <>
              <StatusDot variant="at_risk" />
              {contactPending}
            </>
          ) : (
            <MissingValue />
          )}
        </span>
        <NavChevron />
      </Link>
    </li>
  );
}
