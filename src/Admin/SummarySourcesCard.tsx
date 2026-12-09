import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";

// The BE does not record the acquisition channel of an account, so there is no table to show.
export function SummarySourcesCard() {
  return (
    <SummaryCard
      id="summary-sources-title"
      title="¿De dónde llegan?"
      subtitle="Nuevas usuarias por canal"
      testId="summary-sources"
    >
      <div
        className="flex min-h-40 flex-1 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-default px-4 py-6 text-center"
        data-testid="summary-sources-missing"
      >
        <MissingValue label="No disponible aún" />
        <p className="type-body-sm text-text-muted">
          El backend todavía no registra el canal por el que llega cada usuaria.
        </p>
      </div>
    </SummaryCard>
  );
}
