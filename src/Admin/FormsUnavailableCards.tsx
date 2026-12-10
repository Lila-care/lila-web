import { FORMS_BLOCK_TITLES, type FormsUnavailableKey } from "@/Admin/formsBlockKeys";
import {
  UnavailableCard,
  type UnavailableCardProps,
} from "@/Admin/UnavailableCard";

type UnavailableCopy = Pick<
  UnavailableCardProps,
  "subtitle" | "definition" | "reason" | "footnote"
>;

// Privacy: whatever these cards show later is aggregated, never one user's answers.
const AGGREGATE_ONLY =
  "Se muestran solo en agregado: nunca las respuestas de una usuaria.";

const COPY: Record<FormsUnavailableKey, UnavailableCopy> = {
  abandonment: {
    subtitle: "Cuántas usuarias llegan a cada pregunta del onboarding",
    definition:
      "Por cada pregunta del onboarding, cuántas usuarias llegaron a ella y cuántas se fueron ahí, para ver dónde se corta el formulario. Siempre en agregado.",
    reason:
      "El backend todavía no guarda en qué pregunta se detuvo cada usuaria.",
    footnote: AGGREGATE_ONLY,
  },
  phases: {
    subtitle: "Síntomas del día · en agregado",
    definition:
      "Cuántos formularios de síntomas se completaron en cada fase del ciclo (menstrual, folicular, ovulatoria, lútea, sin datos). Solo conteos agregados.",
    reason:
      "El backend todavía no relaciona los formularios completados con la fase del ciclo.",
    footnote: AGGREGATE_ONLY,
  },
  exit: {
    subtitle: "Encuesta de salida · en agregado",
    definition:
      "Los motivos que las usuarias eligieron en la encuesta de salida, con cuántas respuestas y qué porcentaje es cada uno. Solo conteos agregados.",
    reason: "El backend todavía no entrega las respuestas de la encuesta de salida.",
    footnote: AGGREGATE_ONLY,
  },
};

export function FormsUnavailableCard({ blockKey }: { blockKey: FormsUnavailableKey }) {
  const { subtitle, definition, reason, footnote } = COPY[blockKey];
  return (
    <UnavailableCard
      title={FORMS_BLOCK_TITLES[blockKey]}
      subtitle={subtitle}
      definition={definition}
      reason={reason}
      footnote={footnote}
      testIdBase={`forms-${blockKey}`}
    />
  );
}
