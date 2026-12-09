import { cn } from "@lila-care/design-system";
import {
  STATUS_DOT_CLASSES,
  type StatusVariant,
} from "@/Admin/ledger/statusVariants";

// 8px colored dot of a status. Decorative: the text label always sits next to it.
export function StatusDot({
  variant,
  className,
}: {
  variant: StatusVariant;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "size-2 shrink-0 rounded-full",
        STATUS_DOT_CLASSES[variant],
        className,
      )}
      data-status={variant}
      aria-hidden="true"
    />
  );
}
