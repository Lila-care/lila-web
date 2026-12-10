import type { ReviewStatus } from "@/api/learn";
import { REVIEW_STATUS_LABEL } from "@/Admin/contentLabels";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

// Same dot + label as FormStatusBadge, keyed by the Learn review status. The label always
// carries the meaning; the dot only reuses the ledger colors (published = green, in review =
// blue, changes requested = amber, approved = purple, draft/archived = muted).
const STATUS_DOT_VARIANT: Record<ReviewStatus, StatusVariant> = {
  DRAFT: "inactive",
  IN_REVIEW: "unconfirmed",
  CHANGES_REQUESTED: "at_risk",
  APPROVED: "onboarding",
  PUBLISHED: "active",
  ARCHIVED: "inactive",
};

export function ContentStatusBadge({ status }: { status: ReviewStatus }) {
  return (
    <span
      data-testid="content-status-badge"
      data-status={status}
      className="type-body-sm inline-flex items-center gap-1.5 whitespace-nowrap text-text-secondary"
    >
      <StatusDot variant={STATUS_DOT_VARIANT[status]} />
      {REVIEW_STATUS_LABEL[status]}
    </span>
  );
}
