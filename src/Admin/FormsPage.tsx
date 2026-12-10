import { useState } from "react";
import AdminLayout from "@/Admin/AdminLayout";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { FormDetailView } from "@/Admin/FormDetailView";
import { FormEditor } from "@/Admin/FormEditor";
import { FormsOverview } from "@/Admin/FormsOverview";
import { TextButton } from "@/Admin/ledger/LedgerButton";
import { useFormEditor } from "@/Admin/useFormEditor";
import { useForms } from "@/Admin/useForms";
import type { CreateFormPayload, UpdateFormPayload } from "@/api/forms";

type ViewMode =
  { kind: "list" } | { kind: "create" } | { kind: "detail"; formId: string };

function FormsPage() {
  const { forms, loading, error, refetch } = useForms();
  const [view, setView] = useState<ViewMode>({ kind: "list" });

  const selectedFormId = view.kind === "detail" ? view.formId : null;
  const editor = useFormEditor(selectedFormId);
  const backToList = () => setView({ kind: "list" });

  const handleCreate = async (payload: CreateFormPayload) => {
    const created = await editor.create(payload);
    if (!created) return;
    refetch();
    backToList();
  };

  const handleUpdate = async (payload: UpdateFormPayload) => {
    if (!editor.form) return;
    const updated = await editor.update(editor.form.formId, payload);
    if (updated) refetch();
  };

  const handlePublish = async (formId: string) => {
    await editor.publish(formId);
    refetch();
  };

  const handleUnpublish = async (formId: string) => {
    await editor.unpublish(formId);
    refetch();
  };

  return (
    <AdminLayout>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="forms-page"
      >
        {view.kind === "list" ? (
          <FormsOverview
            forms={forms}
            formsLoading={loading}
            formsError={error}
            onRetryForms={refetch}
            onSelect={(formId) => setView({ kind: "detail", formId })}
            onCreate={() => setView({ kind: "create" })}
          />
        ) : (
          <>
            <AdminPageHeader
              title="Formularios"
              actions={
                <TextButton onClick={backToList} data-testid="forms-back-button">
                  ← Volver a la lista
                </TextButton>
              }
            />
            <div className="min-w-0 rounded-2xl bg-surface-default p-6">
              {view.kind === "create" ? (
                <div className="space-y-5">
                  <h2 className="font-[Poppins] text-lg font-semibold text-brand-dark">
                    Nuevo formulario
                  </h2>
                  <FormEditor
                    saving={editor.saving}
                    saveError={editor.saveError}
                    onCreate={handleCreate}
                    onUpdate={() => {}}
                    onCancel={backToList}
                  />
                </div>
              ) : (
                <FormDetailView
                  loading={editor.loading}
                  loadError={editor.loadError}
                  saving={editor.saving}
                  saveError={editor.saveError}
                  form={editor.form}
                  onPublish={handlePublish}
                  onUnpublish={handleUnpublish}
                  onUpdate={handleUpdate}
                  onCancelEdit={backToList}
                />
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

export default FormsPage;
