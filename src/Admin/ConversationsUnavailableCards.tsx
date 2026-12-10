import {
  CONVERSATIONS_BLOCK_TITLES,
  type ConversationsBlockKey,
} from "@/Admin/conversationsBlockKeys";
import {
  UnavailableCard,
  type UnavailableCardProps,
} from "@/Admin/UnavailableCard";

type UnavailableKey = Extract<ConversationsBlockKey, "topics" | "review">;

type UnavailableCopy = Pick<
  UnavailableCardProps,
  "subtitle" | "definition" | "reason" | "footnote"
>;

// Privacy: whatever these cards show later is aggregated by topic, never chat content.
const AGGREGATE_ONLY =
  "Los temas se muestran solo en agregado: nunca el contenido de las conversaciones.";

const COPY: Record<UnavailableKey, UnavailableCopy> = {
  topics: {
    subtitle: "Clasificación automática en agregado",
    definition:
      "Los cinco temas más conversados en el rango, con cuántas conversaciones y qué porcentaje es. Siempre en agregado, nunca el contenido.",
    reason: "El backend todavía no clasifica las conversaciones por tema.",
    footnote: AGGREGATE_ONLY,
  },
  review: {
    subtitle: "Marcadas como no útiles · para el equipo de contenido",
    definition:
      "Los temas con más respuestas de Lila calificadas como no útiles en la semana, para que el equipo de contenido las revise. Siempre por tema, sin datos de la usuaria.",
    reason: "El backend todavía no guarda calificaciones de las respuestas.",
    footnote: AGGREGATE_ONLY,
  },
};

export function ConversationsUnavailableCard({
  blockKey,
}: {
  blockKey: UnavailableKey;
}) {
  const { subtitle, definition, reason, footnote } = COPY[blockKey];
  return (
    <UnavailableCard
      title={CONVERSATIONS_BLOCK_TITLES[blockKey]}
      subtitle={subtitle}
      definition={definition}
      reason={reason}
      footnote={footnote}
      testIdBase={`conversations-${blockKey}`}
    />
  );
}
