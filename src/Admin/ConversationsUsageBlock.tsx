import type { DashboardStatsDto } from "@/api/dashboard";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { CONVERSATIONS_BLOCK_TITLES } from "@/Admin/conversationsBlockKeys";
import { chatUsageShare, hasNoConversations } from "@/Admin/conversationsMetrics";
import { KpiInformative } from "@/Admin/ledger/KpiInformative";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { KPI_ROW_CLASS, SummarySection } from "@/Admin/SummaryLayout";

const UNAVAILABLE_LABEL = "No disponible aún";

// "Uso del chat": three read-only KPIs and the "Free en el tope" card. Only the usage share has
// data in the BE; the rest say so instead of drawing numbers.
export function ConversationsUsageBlock({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;
  const usage = chatUsageShare(stats);

  return (
    <SummarySection
      id="conversations-usage-title"
      title={CONVERSATIONS_BLOCK_TITLES.usage}
      subtitle={`Últimos ${days} días`}
      testId="conversations-usage"
    >
      {hasNoConversations(stats) && (
        <p
          className="type-body-sm text-text-secondary"
          data-testid="conversations-usage-empty"
        >
          Nadie conversó con Lila en los últimos {days} días. Cuando las
          usuarias empiecen a usar el chat, vas a ver su uso acá.
        </p>
      )}
      <div className={KPI_ROW_CLASS}>
        <KpiInformative
          testId="kpi-chat-users"
          label="Usan el chat"
          definition="Usuarias registradas en el rango elegido que tuvieron su primera conversación con Lila, sobre todas las registradas en ese rango. No incluye a las usuarias registradas antes del rango."
          value={usage ? formatPercent(usage.ratio) : <MissingValue />}
          variationUnavailable
          note={
            usage
              ? `${formatCount(usage.part)} de ${formatCount(usage.total)} usuarias`
              : `Nadie se registró en los últimos ${days} días`
          }
        />
        <KpiInformative
          testId="kpi-conversations-per-user"
          label="Conversaciones por usuaria"
          definition="Conversaciones del rango divididas entre las usuarias que usan el chat. El backend todavía no entrega cuántas usuarias distintas conversaron en el rango: dividir por las que tuvieron su primera conversación mezclaría dos poblaciones distintas."
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          variationUnavailable
          note="Entre las que usan el chat"
        />
        <KpiInformative
          testId="kpi-useful-answers"
          label="Respuestas útiles"
          definition="Porcentaje de respuestas de Lila que las usuarias calificaron como útiles, sobre el total de calificaciones. El backend todavía no guarda calificaciones."
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          variationUnavailable
          note="Calificaciones útiles sobre el total"
        />
        <KpiNavigable
          testId="kpi-free-at-cap"
          status="onboarding"
          label="Free en el tope de 3 mensajes"
          value={<MissingValue label={UNAVAILABLE_LABEL} />}
          description="Llegaron al límite diario 2+ veces"
          destinationLabel="Ver candidatas a Premium"
          href={null}
          fluid
        />
      </div>
    </SummarySection>
  );
}
