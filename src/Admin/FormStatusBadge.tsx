import { FormStatus } from "@/api/forms";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import type { StatusVariant } from "@/Admin/ledger/statusVariants";

const STATUS_LABEL: Record<FormStatus, string> = {
  draft: "Borrador",
  live: "Publicado",
  archived: "Archivado",
};

// Reuses the dot colors of the ledger: published = green, draft = muted, archived = amber.
const STATUS_DOT_VARIANT: Record<FormStatus, StatusVariant> = {
  draft: "inactive",
  live: "active",
  archived: "at_risk",
};

export function FormStatusBadge({ status }: { status: FormStatus }) {
  return (
    <span
      data-testid="form-status-badge"
      data-status={status}
      className="type-body-sm inline-flex items-center gap-1.5 text-text-secondary"
    >
      <StatusDot variant={STATUS_DOT_VARIANT[status]} />
      {STATUS_LABEL[status]}
    </span>
  );
}
