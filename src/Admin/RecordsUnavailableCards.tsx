import {
  RECORDS_BLOCK_TITLES,
  type RecordsBlockKey,
} from "@/Admin/recordsBlockKeys";
import { UnavailableCard, type UnavailableCardProps } from "@/Admin/UnavailableCard";

type UnavailableKey = Exclude<RecordsBlockKey, "habit" | "weekly">;

type UnavailableCopy = Pick<
  UnavailableCardProps,
  "subtitle" | "definition" | "reason" | "footnote"
>;

const COPY: Record<UnavailableKey, UnavailableCopy> = {
  symptoms: {
    subtitle: "En agregado · % de usuarias que lo registraron",
    definition:
      "Los cinco síntomas más registrados en el rango, con cuántas usuarias lo registraron y qué porcentaje es. Siempre en agregado.",
    reason: "El backend todavía no entrega el conteo de síntomas.",
    footnote: "Nunca se muestra el síntoma de una usuaria concreta (Ley 1581).",
  },
  phases: {
    subtitle: "En agregado · sirve para planear contenido y notificaciones por fase",
    definition:
      "Cuántas usuarias están hoy en cada fase del ciclo (menstrual, folicular, ovulatoria, lútea y sin datos suficientes). Siempre en agregado.",
    reason: "El backend todavía no entrega el conteo de usuarias por fase.",
  },
  cycleLength: {
    subtitle: "En agregado · rango válido 15–90 días",
    definition:
      "Cuántas usuarias reportan un ciclo de menos de 24 días, de 24 a 35, de más de 35 o irregular. Siempre en agregado.",
    reason: "El backend todavía no entrega la duración de ciclo reportada.",
  },
};

export function RecordsUnavailableCard({ blockKey }: { blockKey: UnavailableKey }) {
  const { subtitle, definition, reason, footnote } = COPY[blockKey];
  return (
    <UnavailableCard
      title={RECORDS_BLOCK_TITLES[blockKey]}
      subtitle={subtitle}
      definition={definition}
      reason={reason}
      footnote={footnote}
      testIdBase={`records-${blockKey}`}
    />
  );
}
