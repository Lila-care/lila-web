import { cn } from "@lila-care/design-system";
import { LedgerButton } from "@/Admin/ledger/LedgerButton";
import { ExportButton } from "@/Admin/ledger/ExportButton";

export interface CreateAction {
  label: string;
  onClick: () => void;
  testId: string;
}

export interface ExportAction {
  exporting: boolean;
  onClick: () => void;
}

interface PlansHeaderActionsProps {
  create: CreateAction | null;
  // Only the Planes tab exports (payments).
  exportAction: ExportAction | null;
  // Rendered twice: in the header from md, full width below the tabs on mobile.
  placement: "header" | "mobile";
}

export function PlansHeaderActions({
  create,
  exportAction,
  placement,
}: PlansHeaderActionsProps) {
  if (!create) return null;
  const suffix = placement === "mobile" ? "-mobile" : "";

  return (
    <div
      className={cn(
        "gap-3",
        placement === "header"
          ? "hidden shrink-0 md:flex"
          : "flex flex-col md:hidden",
      )}
    >
      {exportAction && (
        <ExportButton
          exporting={exportAction.exporting}
          onClick={exportAction.onClick}
          testId={`plans-export${suffix}`}
        />
      )}
      <LedgerButton
        onClick={create.onClick}
        data-testid={`${create.testId}${suffix}`}
      >
        {create.label}
      </LedgerButton>
    </div>
  );
}
