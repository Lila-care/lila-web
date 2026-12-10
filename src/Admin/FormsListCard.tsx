import type { LilaForm } from "@/api/forms";
import { FormStatusBadge } from "@/Admin/FormStatusBadge";
import { LedgerButton } from "@/Admin/ledger/LedgerButton";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { NavChevron } from "@/Admin/ledger/NavChevron";
import { SummaryCard } from "@/Admin/SummaryLayout";

interface FormsListCardProps {
  forms: LilaForm[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelect: (formId: string) => void;
  onCreate: () => void;
}

function questionCountLabel(count: number): string {
  return `${count} preg.`;
}

function FormRow({ form, onSelect }: { form: LilaForm; onSelect: (formId: string) => void }) {
  return (
    <li className="border-b border-border-default last:border-b-0">
      <button
        type="button"
        onClick={() => onSelect(form.formId)}
        className="flex w-full min-w-0 items-center justify-between gap-3 rounded-md py-3 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-teal-700"
        data-testid="form-row"
      >
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="type-body-md-strong break-words text-text-primary">
            {form.name}
          </span>
          <span className="flex flex-wrap items-center gap-x-2">
            <FormStatusBadge status={form.status} />
            <span className="type-body-sm text-text-muted">v{form.version}</span>
            {form.objective && (
              <span className="type-body-sm break-words text-text-muted">
                · {form.objective}
              </span>
            )}
          </span>
        </span>
        <span className="type-body-sm flex shrink-0 items-center gap-3 text-text-muted">
          {questionCountLabel(form.questions.length)}
          <NavChevron />
        </span>
      </button>
    </li>
  );
}

function ListBody({
  forms,
  loading,
  error,
  onRetry,
  onSelect,
}: Omit<FormsListCardProps, "onCreate">) {
  if (loading) return <LedgerSkeleton rows={4} testId="forms-loading" label="Cargando formularios…" />;
  if (error) {
    return (
      <LedgerError
        message="No pudimos cargar los formularios."
        detail={error}
        onRetry={onRetry}
        testId="forms-error"
      />
    );
  }
  if (forms.length === 0) {
    return (
      <LedgerEmptyState
        testId="forms-empty"
        title="Todavía no hay formularios creados."
        description={'Usá "+ Nuevo formulario" para crear el primero como borrador.'}
      />
    );
  }
  return (
    <>
      <ul>
        {forms.map((form) => (
          <FormRow key={form.formId} form={form} onSelect={onSelect} />
        ))}
      </ul>
      <p className="type-body-sm text-text-muted" data-testid="forms-metrics-missing">
        % completado e iniciaron por formulario: <MissingValue label="No disponible aún" />
      </p>
    </>
  );
}

// "Formularios": the door to open, edit and create forms. Every form shown here is real (name,
// status, version, objective, question count); the per-form completion figures are not served.
export function FormsListCard({ onCreate, ...body }: FormsListCardProps) {
  return (
    <SummaryCard
      id="forms-list-title"
      title="Formularios"
      subtitle="Toca uno para abrirlo y editarlo"
      aside={
        <LedgerButton onClick={onCreate} data-testid="forms-create-button">
          + Nuevo formulario
        </LedgerButton>
      }
      testId="forms-list"
    >
      <ListBody {...body} />
    </SummaryCard>
  );
}
