import { useState } from "react";
import { LilaForm } from "@/api/forms";

interface FormStatusActionProps {
  form: LilaForm;
  saving: boolean;
  onConfirm: (formId: string) => void;
}

const CONFIRM_BOX_CLASS =
  "rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-3";
const PRIMARY_BUTTON_CLASS =
  "bg-primary text-white rounded-lg px-5 py-2 text-sm font-medium hover:opacity-90 transition disabled:opacity-50";
const CANCEL_BUTTON_CLASS =
  "rounded-lg px-5 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 transition";
const REQUEST_BUTTON_CLASS =
  "bg-green-600 text-white rounded-lg px-6 py-2.5 font-medium hover:opacity-90 transition";

// Draft -> live. The request button asks for confirmation first; nothing is sent until "Sí,
// publicar". The confirmation state is local: it never outlives the form being shown.
export function PublishAction({ form, saving, onConfirm }: FormStatusActionProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className={REQUEST_BUTTON_CLASS}
        data-testid="publish-button"
      >
        Publicar
      </button>
    );
  }

  return (
    <div className={CONFIRM_BOX_CLASS} data-testid="publish-confirm">
      <p className="text-sm text-amber-800">
        ¿Publicar este form? Pasará de borrador a estado &quot;live&quot; y ya no
        se podrá editar.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => onConfirm(form.formId)}
          disabled={saving}
          className={PRIMARY_BUTTON_CLASS}
          data-testid="publish-confirm-button"
        >
          {saving ? "Publicando..." : "Sí, publicar"}
        </button>
        <button
          onClick={() => setConfirming(false)}
          className={CANCEL_BUTTON_CLASS}
          data-testid="publish-cancel-button"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

const UNPUBLISH_DEFAULT_WARNING =
  "¿Pasar este form a borrador? Mientras esté en borrador, ninguna usuaria nueva verá el onboarding al loguearse, y las que estén a mitad de encuesta en este momento quedarán huérfanas hasta que se vuelva a publicar de nuevo.";
const UNPUBLISH_WARNING =
  '¿Pasar este form a borrador? Volverá a ser editable y dejará de estar disponible como "live".';

// Live -> draft. The default form (onboarding) gets the stronger warning.
export function UnpublishAction({ form, saving, onConfirm }: FormStatusActionProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className={REQUEST_BUTTON_CLASS}
        data-testid="unpublish-button"
      >
        Pasar a borrador
      </button>
    );
  }

  return (
    <div className={CONFIRM_BOX_CLASS} data-testid="unpublish-confirm">
      <p className="text-sm text-amber-800">
        {form.isDefault ? UNPUBLISH_DEFAULT_WARNING : UNPUBLISH_WARNING}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => onConfirm(form.formId)}
          disabled={saving}
          className={PRIMARY_BUTTON_CLASS}
          data-testid="unpublish-confirm-button"
        >
          {saving ? "Pasando a borrador..." : "Sí, pasar a borrador"}
        </button>
        <button
          onClick={() => setConfirming(false)}
          className={CANCEL_BUTTON_CLASS}
          data-testid="unpublish-cancel-button"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}
