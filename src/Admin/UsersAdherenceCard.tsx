import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummaryCard } from "@/Admin/SummaryLayout";

const FEATURES = [
  "Registra ciclo o síntomas",
  "Escribe en el diario",
  "Habla con Lila",
  "Lee artículos de Aprende",
];

// Figma "Adherencia" (1215:177): how often each active user uses each feature. The backend
// does not measure frequency per user and feature yet, so the rows keep the layout with empty
// tracks and say so instead of drawing numbers.
export function UsersAdherenceCard() {
  return (
    <SummaryCard
      id="users-adherence-title"
      title="Adherencia"
      subtitle="Frecuencia por usuaria activa · últimas 4 semanas"
      testId="users-adherence"
    >
      <ul className="flex flex-col gap-4">
        {FEATURES.map((feature) => (
          <li key={feature} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-3">
              <span className="type-body-md min-w-0 text-text-primary">{feature}</span>
              <span className="type-body-sm shrink-0">
                <MissingValue label="No disponible aún" />
              </span>
            </div>
            <div className="h-2 rounded-full bg-surface-muted" aria-hidden="true" />
          </li>
        ))}
      </ul>
    </SummaryCard>
  );
}
