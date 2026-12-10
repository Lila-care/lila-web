import { LedgerButton } from "@/Admin/ledger/LedgerButton";

export interface ToolbarAction {
  label: string;
  onClick: () => void;
  testId: string;
}

interface PlansToolbarProps {
  // "3 planes · 2 activos" for the open tab; null while it loads or fails.
  summary: string | null;
  action: ToolbarAction | null;
}

// The row above a tab's list: how many items it holds and its create action. From `md` the
// action sits at the right; below it drops under the tabs, full width (Figma 375).
export function PlansToolbar({ summary, action }: PlansToolbarProps) {
  if (!summary && !action) return null;
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        {summary ? (
          <p
            className="type-body-sm text-text-secondary"
            data-testid="plans-page-subtitle"
          >
            {summary}
          </p>
        ) : (
          <span />
        )}
        {action && (
          <LedgerButton
            onClick={action.onClick}
            className="hidden shrink-0 md:inline-flex"
            data-testid={action.testId}
          >
            {action.label}
          </LedgerButton>
        )}
      </div>
      {action && (
        <LedgerButton
          onClick={action.onClick}
          className="w-full md:hidden"
          data-testid={`${action.testId}-mobile`}
        >
          {action.label}
        </LedgerButton>
      )}
    </>
  );
}
