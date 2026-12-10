import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import {
  RECORDS_BLOCK_TITLES,
  type RecordsBlockKey,
} from "@/Admin/recordsBlockKeys";
import { SummaryCard } from "@/Admin/SummaryLayout";

type UnavailableKey = Exclude<RecordsBlockKey, "habit" | "weekly">;

interface UnavailableCopy {
  subtitle: string;
  // What the card will show once the BE serves it (read by the ⓘ).
  definition: string;
  // Why it is empty today.
  reason: string;
  footnote?: string;
}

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

// A chart card whose data the BE does not serve yet. It keeps its place, title and subtitle
// from the frame and says so, with no invented rows or figures.
export function RecordsUnavailableCard({ blockKey }: { blockKey: UnavailableKey }) {
  const copy = COPY[blockKey];
  const title = RECORDS_BLOCK_TITLES[blockKey];
  return (
    <SummaryCard
      id={`records-${blockKey}-title`}
      title={title}
      subtitle={copy.subtitle}
      aside={
        <DefinitionTip
          label={`¿Qué muestra ${title}?`}
          testId={`records-${blockKey}-definition`}
          placement="end"
        >
          {copy.definition}
        </DefinitionTip>
      }
      testId={`records-${blockKey}`}
    >
      <div
        className="flex min-h-40 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-default px-4 py-8 text-center"
        data-testid={`records-${blockKey}-missing`}
      >
        <MissingValue label="No disponible aún" />
        <p className="type-body-sm text-text-muted">{copy.reason}</p>
      </div>
      {copy.footnote && (
        <p className="type-body-sm text-text-muted">{copy.footnote}</p>
      )}
    </SummaryCard>
  );
}
