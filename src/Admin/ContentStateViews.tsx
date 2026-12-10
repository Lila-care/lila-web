import { ReactNode } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { SECONDARY_BUTTON } from "@/Admin/contentUi";

export function ContentLoading({
  label,
  testId,
}: {
  label: string;
  testId: string;
}) {
  return (
    <div
      className="type-body-md flex items-center gap-2 py-12 text-text-muted"
      data-testid={testId}
      role="status"
    >
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ContentError({
  message,
  onRetry,
  testId,
}: {
  message: string;
  onRetry?: () => void;
  testId: string;
}) {
  return (
    <div
      className="flex flex-col items-start gap-3 rounded-[12px] border border-status-danger-dot bg-status-danger-bg p-4 text-text-primary"
      data-testid={testId}
      role="alert"
    >
      <p className="flex items-start gap-2 text-sm">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-status-danger-text" aria-hidden="true" />
        <span>{message}</span>
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={SECONDARY_BUTTON}>
          Reintentar
        </button>
      )}
    </div>
  );
}

export function ContentEmpty({
  title,
  children,
  testId,
}: {
  title: string;
  children?: ReactNode;
  testId: string;
}) {
  return (
    <div className="py-16 text-center" data-testid={testId}>
      <p className="mb-1 text-text-secondary">{title}</p>
      {children && <div className="text-sm text-text-muted">{children}</div>}
    </div>
  );
}

// Inline error for a failed write, with an optional action (e.g. reload on a concurrent edit).
export function MutationErrorAlert({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div
      className="flex flex-col gap-3 rounded-[10px] border border-status-danger-dot bg-status-danger-bg p-3 text-sm text-text-primary sm:flex-row sm:items-center sm:justify-between"
      data-testid="content-mutation-error"
      role="alert"
    >
      <p className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-status-danger-text" aria-hidden="true" />
        <span>{message}</span>
      </p>
      {action}
    </div>
  );
}
