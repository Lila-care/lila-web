import { Link } from "wouter";
import type { DashboardStatsDto } from "@/api/dashboard";
import type { UserStage } from "@/api/users";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { FunnelNavRow } from "@/Admin/ledger/FunnelNavRow";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { buildUsersHref } from "@/Admin/usersFilters";

interface Step {
  testId: string;
  label: string;
  count: number;
  // Stage where users of the step sit today; "" = the whole registered cohort.
  stage: UserStage | "";
}

// Three steps of the general funnel (Figma 1213:14). "Activadas" = finished onboarding.
function buildSteps(stats: DashboardStatsDto): Step[] {
  const { funnel } = stats;
  return [
    { testId: "funnel-row-registered", label: "Registradas", count: funnel.registered, stage: "" },
    { testId: "funnel-row-onboardingCompleted", label: "Activadas", count: funnel.onboardingCompleted, stage: "onboarding_completed" },
    { testId: "funnel-row-activeSubscription", label: "Suscriptoras", count: funnel.activeSubscription, stage: "subscribed" },
  ];
}

const DROP_LABELS = ["", "no se activaron", "siguen en Free"];

export function SummaryFunnelCard({ stats }: { stats: DashboardStatsDto }) {
  const { from, to, days } = stats.range;
  const steps = buildSteps(stats);
  const registered = stats.funnel.registered;

  return (
    <SummaryCard
      id="summary-funnel-title"
      title="Embudo general"
      subtitle={`Registradas en los últimos ${days} días · % sobre el paso anterior`}
      aside={
        <DefinitionTip
          label="¿Cómo se lee el embudo?"
          testId="funnel-definition"
          placement="end"
        >
          Cada fila abre las usuarias que hoy están en esa etapa (todas, con onboarding completo o con plan), no las que alguna vez llegaron al paso.
        </DefinitionTip>
      }
      testId="funnel-section"
    >
      {registered === 0 ? (
        <p
          className="type-body-sm py-2 text-text-secondary"
          data-testid="funnel-empty"
        >
          Nadie se registró en los últimos {days} días.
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
                droppedLabel={DROP_LABELS[index]}
                href={buildUsersHref({ stage: step.stage, from, to })}
              />
            );
          })}
        </ul>
      )}
      <Link
        href={buildUsersHref({ from, to })}
        className="type-caption-medium self-start rounded-xs focus-visible:outline-2 focus-visible:outline-teal-700"
        data-testid="funnel-view-all"
      >
        <span className="text-brand-primary">
          Ver el embudo completo en Usuarias →
        </span>
      </Link>
    </SummaryCard>
  );
}
