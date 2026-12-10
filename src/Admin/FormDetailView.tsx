import { LilaForm, UpdateFormPayload } from "@/api/forms";
import { FormEditor } from "@/Admin/FormEditor";
import { FormStatusBadge } from "@/Admin/FormStatusBadge";
import { PublishAction, UnpublishAction } from "@/Admin/FormStatusActions";

interface FormDetailViewProps {
  loading: boolean;
  loadError: string | null;
  saving: boolean;
  saveError: string | null;
  form: LilaForm | null;
  onPublish: (formId: string) => void;
  onUnpublish: (formId: string) => void;
  onUpdate: (payload: UpdateFormPayload) => void;
  onCancelEdit: () => void;
}

function ReadOnlyFormSummary({ form }: { form: LilaForm }) {
  return (
    <div className="space-y-4 max-w-2xl" data-testid="form-readonly-summary">
      <p className="text-gray-700">{form.description}</p>
      <p className="text-sm text-gray-500">Objetivo: {form.objective}</p>
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-2">
          Preguntas ({form.questions.length})
        </h3>
        <ul className="space-y-1 text-sm text-gray-600 list-disc list-inside">
          {form.questions.map((q) => (
            <li key={q.id}>{q.text}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

// Draft forms are editable and can be published; live forms are read-only and can go back to
// draft; any other status is read-only with no action.
function FormDetailBody({
  form,
  saving,
  saveError,
  onPublish,
  onUnpublish,
  onUpdate,
  onCancelEdit,
}: Pick<
  FormDetailViewProps,
  "saving" | "saveError" | "onPublish" | "onUnpublish" | "onUpdate" | "onCancelEdit"
> & { form: LilaForm }) {
  if (form.status === "draft") {
    return (
      <>
        <FormEditor
          initialForm={form}
          saving={saving}
          saveError={saveError}
          onCreate={() => {}}
          onUpdate={onUpdate}
          onCancel={onCancelEdit}
        />
        <PublishAction form={form} saving={saving} onConfirm={onPublish} />
      </>
    );
  }

  return (
    <>
      <ReadOnlyFormSummary form={form} />
      {form.status === "live" && (
        <UnpublishAction form={form} saving={saving} onConfirm={onUnpublish} />
      )}
    </>
  );
}

export function FormDetailView({
  loading,
  loadError,
  form,
  ...rest
}: FormDetailViewProps) {
  if (loading) {
    return (
      <p className="text-gray-500" data-testid="form-detail-loading">
        Cargando form...
      </p>
    );
  }

  if (loadError) {
    return (
      <p className="text-red-600" data-testid="form-detail-error">
        Error al cargar el form: {loadError}
      </p>
    );
  }

  if (!form) {
    return (
      <p className="text-gray-400" data-testid="form-detail-empty">
        Este form no existe.
      </p>
    );
  }

  return (
    <div className="space-y-6" data-testid="form-detail">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-[Poppins] text-lg font-semibold text-brand-dark">
          {form.name}
        </h2>
        <FormStatusBadge status={form.status} />
      </div>

      {form.status !== "draft" && (
        <p className="text-sm text-gray-400" data-testid="form-readonly-note">
          Este form es de solo lectura porque su estado es &quot;{form.status}
          &quot;. Solo los forms en borrador se pueden editar.
        </p>
      )}

      <FormDetailBody form={form} {...rest} />
    </div>
  );
}
