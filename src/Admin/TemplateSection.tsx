import { useEffect, useState } from "react";
import {
  getTemplate,
  updateTemplate,
  LilaTemplate,
  UpdateTemplateDto,
} from "@/api/lila";
import { useAuth } from "@/auth/AuthContext";

export function TemplateSection() {
  const { token } = useAuth();

  const [template, setTemplate] = useState<LilaTemplate | null>(null);
  const [loadingTemplate, setLoadingTemplate] = useState(true);
  const [templateError, setTemplateError] = useState<string | null>(null);

  const [form, setForm] = useState<UpdateTemplateDto>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoadingTemplate(true);
    getTemplate(token)
      .then((t) => {
        setTemplate(t);
        setForm({
          name: t.name,
          systemPrompt: t.systemPrompt,
          defaultModel: t.defaultModel,
          freeQuestionLimit: t.freeQuestionLimit,
          isActive: t.isActive,
        });
      })
      .catch((e) =>
        setTemplateError(
          e instanceof Error ? e.message : "Error al cargar el template",
        ),
      )
      .finally(() => setLoadingTemplate(false));
  }, [token]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]:
        type === "number"
          ? Number(value)
          : type === "checkbox"
            ? (e.target as HTMLInputElement).checked
            : value,
    }));
  };

  const handleToggle = () => {
    setForm((prev) => ({ ...prev, isActive: !prev.isActive }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const updated = await updateTemplate(token, form);
      setTemplate(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  if (loadingTemplate) {
    return (
      <div className="p-10" data-testid="template-loading">
        <p className="text-text-secondary">Cargando template...</p>
      </div>
    );
  }

  if (templateError) {
    return (
      <div className="p-10" data-testid="template-error">
        <p className="text-destructive">
          Error al cargar el template: {templateError}
        </p>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="p-10" data-testid="template-empty">
        <p className="text-text-muted">No hay template configurado.</p>
      </div>
    );
  }

  return (
    <div className="p-10" data-testid="template-section">
      <h2 className="text-2xl font-semibold mb-2">Template</h2>
      <p className="text-text-muted text-sm mb-6">
        Versión actual:{" "}
        <span className="font-medium text-text-primary">v{template.version}</span>
        {" · "}Última actualización:{" "}
        {new Date(template.updatedAt).toLocaleString("es-VE")}
      </p>

      <form
        onSubmit={handleSave}
        className="space-y-5 max-w-xl"
        data-testid="template-form"
      >
        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Nombre
          </label>
          <input
            type="text"
            name="name"
            value={form.name ?? ""}
            onChange={handleChange}
            className="w-full border border-border-strong rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            data-testid="template-name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            System Prompt
          </label>
          <textarea
            name="systemPrompt"
            value={form.systemPrompt ?? ""}
            onChange={handleChange}
            rows={6}
            className="w-full border border-border-strong rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-y"
            data-testid="template-system-prompt"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Modelo por defecto
          </label>
          <input
            type="text"
            name="defaultModel"
            value={form.defaultModel ?? ""}
            onChange={handleChange}
            className="w-full border border-border-strong rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            data-testid="template-default-model"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-text-primary mb-1">
            Límite de preguntas gratuitas
          </label>
          <input
            type="number"
            name="freeQuestionLimit"
            value={form.freeQuestionLimit ?? 0}
            onChange={handleChange}
            min={0}
            className="w-full border border-border-strong rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            data-testid="template-free-question-limit"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              form.isActive ? "bg-primary" : "bg-border-strong"
            }`}
            data-testid="template-is-active"
            aria-pressed={form.isActive}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                form.isActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
          <label className="text-sm font-medium text-text-primary">
            {form.isActive ? "Activo" : "Inactivo"}
          </label>
        </div>

        {saveError && (
          <p className="text-destructive text-sm" data-testid="template-save-error">
            {saveError}
          </p>
        )}
        {saveSuccess && (
          <p
            className="text-status-success-text text-sm"
            data-testid="template-save-success"
          >
            Template guardado correctamente.
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="bg-primary text-white rounded-lg px-6 py-2.5 font-medium hover:opacity-90 transition disabled:opacity-50"
          data-testid="template-save-button"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>
      </form>
    </div>
  );
}
