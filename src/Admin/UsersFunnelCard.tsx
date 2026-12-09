import type { DashboardStatsDto } from "@/api/dashboard";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { FunnelNavRow } from "@/Admin/ledger/FunnelNavRow";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { buildUsersHref } from "@/Admin/usersFilters";

interface Step {
  testId: string;
  label: string;
  count: number;
  droppedLabel: string;
  // Only the steps that match a user filter lead somewhere.
  href?: string;
}

function buildSteps(stats: DashboardStatsDto): Step[] {
  const { funnel, range } = stats;
  const { from, to } = range;
  return [
    { testId: "users-funnel-registered", label: "Registradas", count: funnel.registered, droppedLabel: "", href: buildUsersHref({ from, to }) },
    { testId: "users-funnel-confirmed", label: "Correo confirmado", count: funnel.confirmed, droppedLabel: "sin confirmar" },
    { testId: "users-funnel-onboardingStarted", label: "Onboarding iniciado", count: funnel.onboardingStarted, droppedLabel: "no empezaron" },
    { testId: "users-funnel-onboardingCompleted", label: "Onboarding completo", count: funnel.onboardingCompleted, droppedLabel: "se quedaron", href: buildUsersHref({ stage: "onboarding_completed", from, to }) },
    { testId: "users-funnel-firstCycleReport", label: "Primer registro de ciclo", count: funnel.firstCycleReport, droppedLabel: "sin registrar" },
    { testId: "users-funnel-firstConversation", label: "Primera conversación", count: funnel.firstConversation, droppedLabel: "sin conversar" },
  ];
}

// Figma "Embudo de activación" (1215:177). Each step counts those who reached it; the frame's
// "Activadas" step needs a 7-day action rule the BE does not compute, so it is not drawn.
export function UsersFunnelCard({ stats }: { stats: DashboardStatsDto }) {
  const steps = buildSteps(stats);
  const registered = stats.funnel.registered;
  return (
    <SummaryCard
      id="users-funnel-title"
      title="Embudo de activación"
      subtitle={`Registradas en ${stats.range.days} días · % sobre el paso anterior`}
      aside={
        <DefinitionTip label="¿Cómo se lee el embudo?" testId="users-funnel-definition" placement="end">
          Cada paso cuenta a quienes lo alcanzaron alguna vez. Registradas y Onboarding completo abren la lista de usuarias; los demás pasos no tienen un filtro equivalente.
        </DefinitionTip>
      }
      testId="users-funnel"
    >
      {registered === 0 ? (
        <p className="type-body-sm py-2 text-text-secondary" data-testid="users-funnel-empty">
          Nadie se registró en los últimos {stats.range.days} días.
        </p>
      ) : (
        <ul>
          {steps.map((step, index) => {
            const previous = index === 0 ? null : steps[index - 1].count;
            return (
              <FunnelNavRow
                key={step.testId}
                testId={step.testId}
                label={step.label}
                count={step.count}
                ratio={previous === null ? 1 : previous > 0 ? step.count / previous : null}
                barRatio={step.count / registered}
                dropped={previous === null ? undefined : Math.max(previous - step.count, 0)}
                droppedLabel={step.droppedLabel}
                href={step.href}
              />
            );
          })}
        </ul>
      )}
    </SummaryCard>
  );
}
