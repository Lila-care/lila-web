import type { DashboardStatsDto } from "@/api/dashboard";
import { CONVERSATIONS_BLOCK_TITLES } from "@/Admin/conversationsBlockKeys";
import { hasNoConversations } from "@/Admin/conversationsMetrics";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { FunnelNavRow } from "@/Admin/ledger/FunnelNavRow";
import { SummaryCard } from "@/Admin/SummaryLayout";

// Steps after "Usaron el chat" that the BE cannot count yet (frame 1219:1064).
const UNAVAILABLE_STEPS = [
  { testId: "chat-funnel-row-returned", label: "Volvieron otro día" },
  { testId: "chat-funnel-row-capped", label: "Llegaron al tope" },
  { testId: "chat-funnel-row-premium", label: "Pasaron a Premium" },
];

// "Del chat a Premium": only the first step has data. A paid subscription is not guaranteed to
// belong to someone who chatted, so "Pasaron a Premium" is not derived from the funnel.
export function ConversationsFunnelCard({ stats }: { stats: DashboardStatsDto }) {
  const { days } = stats.range;

  return (
    <SummaryCard
      id="conversations-funnel-title"
      title={CONVERSATIONS_BLOCK_TITLES.funnel}
      subtitle={`Usuarias registradas en los últimos ${days} días que usaron el chat`}
      aside={
        <DefinitionTip
          label="¿Cómo se lee Del chat a Premium?"
          testId="conversations-funnel-definition"
          placement="end"
        >
          Solo se cuenta el primer paso: las usuarias registradas en el rango que tuvieron su primera conversación. Los demás pasos (volvieron otro día, llegaron al tope, pasaron a Premium) necesitan datos que el backend todavía no entrega; una suscripción activa no garantiza que la usuaria haya usado el chat.
        </DefinitionTip>
      }
      testId="conversations-funnel"
    >
      {hasNoConversations(stats) ? (
        <p
          className="type-body-sm py-2 text-text-secondary"
          data-testid="conversations-funnel-empty"
        >
          Nadie usó el chat en los últimos {days} días.
        </p>
      ) : (
        <ul>
          <FunnelNavRow
            testId="chat-funnel-row-used"
            label="Usaron el chat"
            count={stats.funnel.firstConversation}
            ratio={1}
          />
          {UNAVAILABLE_STEPS.map((step) => (
            <FunnelNavRow
              key={step.testId}
              testId={step.testId}
              label={step.label}
              count={null}
              ratio={null}
            />
          ))}
        </ul>
      )}
    </SummaryCard>
  );
}
