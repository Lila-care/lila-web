import type { ReactNode } from "react";
import { Skeleton } from "@lila-care/design-system";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { useUsersTotals } from "@/Admin/useUsersTotals";
import { stateQuery, type UsersStateKey } from "@/Admin/usersStates";

interface SegmentKpi {
  label: string;
  definition: string;
  // The one KPI of the frames the BE can count (the segment crossed with stage = subscribed);
  // every other one has no data source yet and says so.
  paid?: boolean;
}

const UNAVAILABLE_NOTE = "Aún no se calcula en el backend";

const SEGMENT_KPIS: Record<UsersStateKey, SegmentKpi[]> = {
  active: [
    { label: "Frecuencia promedio", definition: "Acciones por semana de cada usuaria activa, promediadas." },
    { label: "Más usado", definition: "La función que más usan las usuarias activas." },
    { label: "En plan pago", paid: true, definition: "Usuarias activas cuya etapa es «Con plan» (suscripción activa)." },
    { label: "Free con alta actividad", definition: "Usuarias activas sin plan que hacen 5 o más acciones por semana: candidatas a Premium." },
  ],
  at_risk: [
    { label: "Promedio sin actividad", definition: "Días promedio desde la última actividad de las usuarias en riesgo." },
    { label: "Contactadas", definition: "Usuarias del segmento a las que el equipo ya escribió." },
    { label: "Respondieron", definition: "Usuarias contactadas que respondieron." },
    { label: "Motivo más común", definition: "La razón que más dan las usuarias en riesgo cuando responden." },
  ],
  inactive: [
    { label: "Promedio sin actividad", definition: "Días promedio desde la última actividad de las usuarias inactivas." },
    { label: "En plan pago", paid: true, definition: "Usuarias inactivas cuya etapa es «Con plan»: tienen riesgo de cancelar." },
    { label: "Notificaciones apagadas", definition: "Usuarias inactivas que no reciben recordatorios." },
    { label: "Contactadas", definition: "Usuarias del segmento a las que el equipo ya escribió." },
  ],
  onboarding: [
    { label: "Pregunta con más abandono", definition: "La pregunta del onboarding donde más usuarias se quedaron." },
    { label: "Avance promedio", definition: "Porcentaje promedio del onboarding que completaron las usuarias del segmento." },
    { label: "Detenidas +48 h", definition: "Usuarias que llevan más de 48 horas sin avanzar en el onboarding." },
    { label: "Contactadas", definition: "Usuarias del segmento a las que el equipo ya escribió." },
  ],
  unconfirmed: [
    { label: "Correos rebotados", definition: "Usuarias cuyo correo de confirmación rebotó (dirección inválida o con error)." },
    { label: "Correo sin abrir", definition: "Usuarias que nunca abrieron el correo de confirmación." },
    { label: "Abiertos sin confirmar", definition: "Usuarias que abrieron el correo pero no tocaron el botón." },
    { label: "Contactadas", definition: "Usuarias del segmento a las que el equipo ya escribió." },
  ],
};

// Figma 03*: the tint of the summary follows the state (green / amber / lilac / blue).
const SEGMENT_BACKGROUND: Record<UsersStateKey, string> = {
  active: "bg-status-success-bg",
  at_risk: "bg-status-warning-bg",
  inactive: "bg-surface-muted",
  onboarding: "bg-surface-brand-light",
  unconfirmed: "bg-status-info-bg",
};

const PAID_STATES: UsersStateKey[] = ["active", "inactive"];

interface UsersSegmentSummaryProps {
  state: UsersStateKey;
  // Size of the segment, to express "En plan pago" as a share of it.
  count: number | null;
}

// Figma 03* summary block: four KPIs per state, informative (no link, no hover).
export function UsersSegmentSummary({ state, count }: UsersSegmentSummaryProps) {
  const queries = PAID_STATES.includes(state)
    ? { paid: { ...stateQuery(state), stage: "subscribed" as const } }
    : null;
  const { totals, loading } = useUsersTotals(queries);
  const paid = totals?.paid ?? null;

  const readKpi = (kpi: SegmentKpi): { value: ReactNode; note?: string } => {
    if (!kpi.paid) {
      return { value: <MissingValue label="No disponible aún" />, note: UNAVAILABLE_NOTE };
    }
    if (loading) {
      return { value: <Skeleton className="h-7 w-14 rounded-xs bg-surface-default" /> };
    }
    if (paid === null) return { value: <MissingValue label="No disponible aún" /> };
    const share =
      count !== null && count > 0
        ? `${formatPercent(paid / count)} del segmento`
        : "— del segmento";
    return { value: formatCount(paid), note: share };
  };

  return (
    <section
      aria-label="Resumen del segmento"
      className={`grid min-w-0 gap-6 rounded-2xl p-6 sm:grid-cols-2 xl:grid-cols-4 ${SEGMENT_BACKGROUND[state]}`}
      data-testid="users-segment-summary"
      data-state={state}
    >
      {SEGMENT_KPIS[state].map((kpi, index) => {
        const { value, note } = readKpi(kpi);
        return (
          <KpiInformative
            key={kpi.label}
            label={kpi.label}
            definition={kpi.definition}
            value={value}
            note={note}
            testId={`users-segment-kpi-${index + 1}`}
          />
        );
      })}
    </section>
  );
}
