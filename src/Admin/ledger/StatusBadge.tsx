import {
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
  type StatusVariant,
} from "@/Admin/ledger/statusVariants";
import { StatusDot } from "@/Admin/ledger/StatusDot";

// Figma Estado/Badge (1212:3): pill with a colored dot + label. Six states; the text always
// says the state, so the color is never the only channel.
export function StatusBadge({ variant }: { variant: StatusVariant }) {
  return (
    <span
      className={`type-label-md inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 ${STATUS_BADGE_CLASSES[variant]}`}
      data-testid={`status-badge-${variant}`}
    >
      <StatusDot variant={variant} />
      {STATUS_LABELS[variant]}
    </span>
  );
}
