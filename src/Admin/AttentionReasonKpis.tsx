import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import {
  countEmailTypos,
  isTruncated,
  type AttentionGroup,
  type AttentionGroupId,
} from "@/Admin/attentionGroups";
import { SummarySection } from "@/Admin/SummaryLayout";

const UNAVAILABLE = "No disponible aún";

function MissingLine({ label }: { label: string }) {
  return <span data-testid="missing-value">{label}: {UNAVAILABLE}</span>;
}

// Two short lines under each figure, like the frame; every figure is derived from the list or
// stated as unavailable (amounts to collect, muted notifications, renewals do not exist in the BE).
function kpiNote(group: AttentionGroup) {
  const id: AttentionGroupId = group.definition.id;
  switch (id) {
    case "past_due":
      return (
        <>
          <span>Con el pago sin procesar</span>
          <MissingLine label="Monto por cobrar" />
        </>
      );
    case "onboarding_stalled":
      return <span>Más de 24 h sin avanzar</span>;
    case "unconfirmed_email": {
      const typos = countEmailTypos(group.users);
      return (
        <>
          <span>
            {typos} con posible error de tipeo
          </span>
          <span>No han podido entrar</span>
        </>
      );
    }
    case "premium_inactive":
      return <MissingLine label="Renovación" />;
    case "no_action_after_signup":
      return (
        <>
          <span>Sin actividad o sin pago completado</span>
          <MissingLine label="Notificaciones apagadas" />
        </>
      );
  }
}

interface AttentionReasonKpisProps {
  groups: AttentionGroup[];
  total: number;
}

// "Por motivo": 5 informative KPIs (no link, no chevron), one per group of the list below.
export function AttentionReasonKpis({ groups, total }: AttentionReasonKpisProps) {
  const subtitle = isTruncated(total)
    ? `Cuántas hay de cada caso, sobre las primeras ${total} de la lista · la lista de abajo lleva a cada ficha`
    : "Cuántas hay de cada caso · la lista de abajo lleva a cada ficha";

  return (
    <SummarySection
      id="attention-kpis-title"
      title="Por motivo"
      subtitle={subtitle}
      testId="attention-kpis"
    >
      <div className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {groups.map((group) => (
          <KpiInformative
            key={group.definition.id}
            testId={`attention-kpi-${group.definition.id}`}
            label={group.definition.title}
            definition={group.definition.definition}
            value={
              group.available ? (
                group.users.length
              ) : (
                <MissingValue label={UNAVAILABLE} />
              )
            }
            note={kpiNote(group)}
          />
        ))}
      </div>
    </SummarySection>
  );
}
