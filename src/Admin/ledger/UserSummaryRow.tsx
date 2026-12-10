import { Link } from "wouter";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { StatusBadge } from "@/Admin/ledger/StatusBadge";
import { NAV_ROW_STATE_CLASS } from "@/Admin/ledger/navigableStyles";
import {
  USER_SUMMARY_COLUMNS,
  USER_SUMMARY_MIN_WIDTH,
} from "@/Admin/ledger/ledgerColumns";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

interface UserSummaryRowProps {
  email: string;
  status: StatusVariant;
  plan: string;
  onboarding: string;
  adherence: string;
  lastActivity: string;
  // null = no contact data (renders the missing-value dash).
  contact: string | null;
  href: string;
  testId: string;
  // Dev catalog only: render the hover state statically.
  previewHover?: boolean;
}

// Figma Fila/Usuaria (1212:3): email | status badge | plan | onboarding | adherence | last
// activity | contact | chevron. Navigable: one <a> to the user's record.
export function UserSummaryRow({
  email,
  status,
  plan,
  onboarding,
  adherence,
  lastActivity,
  contact,
  href,
  testId,
  previewHover = false,
}: UserSummaryRowProps) {
  return (
    <li className="border-b border-border-default last:border-b-0" data-testid={testId}>
      <Link
        href={href}
        data-preview={previewHover ? "hover" : undefined}
        className={`grid ${USER_SUMMARY_COLUMNS} ${USER_SUMMARY_MIN_WIDTH} h-12 items-center px-4 ${NAV_ROW_STATE_CLASS}`}
      >
        <span className="type-body-md min-w-0 truncate font-medium text-text-primary">
          {email}
        </span>
        <StatusBadge variant={status} />
        <span className="type-body-sm text-text-secondary">{plan}</span>
        <span className="type-body-sm text-text-secondary">{onboarding}</span>
        <span className="type-body-sm text-text-secondary">{adherence}</span>
        <span className="type-body-sm text-text-secondary">{lastActivity}</span>
        <span className="type-body-sm text-text-secondary">
          {contact ?? <MissingValue />}
        </span>
        <NavChevron />
      </Link>
    </li>
  );
}
