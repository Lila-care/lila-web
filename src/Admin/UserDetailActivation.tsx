import type { DashboardUserDetailDto, TimelineMilestoneKey } from "@/api/users";
import { DefinitionTip } from "@/Admin/ledger/DefinitionTip";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { hasPendingOnboarding } from "@/Admin/usersFormat";

type StepState = "done" | "stopped" | "pending";

interface ActivationStep {
  key: string;
  label: string;
  state: StepState;
}

function reached(user: DashboardUserDetailDto, key: TimelineMilestoneKey): boolean {
  return user.timeline.some((milestone) => milestone.key === key && milestone.reachedAt);
}

// "Activada" is not a BE milestone. Provisional rule (explained by the ⓘ): finished the
// onboarding and did something in the app (a cycle record or a conversation).
function isActivated(user: DashboardUserDetailDto): boolean {
  return (
    reached(user, "onboarding_completed") &&
    (reached(user, "first_cycle_report") || reached(user, "first_conversation"))
  );
}

function stoppedStepKey(stoppedAt: TimelineMilestoneKey | null): string | null {
  if (stoppedAt === "confirmed") return "confirmed";
  if (
    stoppedAt === "onboarding_started" ||
    stoppedAt === "onboarding_question_reached" ||
    stoppedAt === "onboarding_completed"
  ) {
    return "onboarding";
  }
  return null;
}

function buildActivationSteps(user: DashboardUserDetailDto): ActivationStep[] {
  const stopKey = stoppedStepKey(user.stoppedAt);
  const stateOf = (key: string, done: boolean): StepState =>
    done ? "done" : key === stopKey ? "stopped" : "pending";
  const { onboarding } = user;
  const onboardingStopped = onboarding
    ? `Onboarding · pregunta ${onboarding.currentQuestionIndex}`
    : "Onboarding sin terminar";
  const onboardingState = stateOf("onboarding", reached(user, "onboarding_completed"));
  return [
    { key: "registered", label: "Registro", state: "done" },
    {
      key: "confirmed",
      label: stateOf("confirmed", reached(user, "confirmed")) === "stopped" ? "Correo sin confirmar" : "Correo confirmado",
      state: stateOf("confirmed", reached(user, "confirmed")),
    },
    {
      key: "onboarding",
      label: onboardingState === "stopped" ? onboardingStopped : "Onboarding completo",
      state: onboardingState,
    },
    { key: "first_cycle_report", label: "Primer registro de ciclo", state: reached(user, "first_cycle_report") ? "done" : "pending" },
    { key: "activated", label: "Activada", state: isActivated(user) ? "done" : "pending" },
  ];
}

const BAR_CLASSES: Record<StepState, string> = {
  done: "bg-brand-primary",
  stopped: "bg-status-warning-dot",
  pending: "bg-surface-brand-medium",
};
const TEXT_CLASSES: Record<StepState, string> = {
  done: "text-text-primary",
  stopped: "text-status-warning-text",
  pending: "text-text-muted",
};
const ICONS: Record<StepState, string> = { done: "✓", stopped: "⚠", pending: "○" };
const STATE_WORDS: Record<StepState, string> = { done: "Listo: ", stopped: "Detenida: ", pending: "Pendiente: " };

export function UserDetailActivation({ user }: { user: DashboardUserDetailDto }) {
  const steps = buildActivationSteps(user);
  return (
    <SummaryCard
      id="user-activation-title"
      title="Progreso de activación"
      subtitle="Dónde va en el embudo"
      testId="user-activation"
      className="@container"
      aside={
        <DefinitionTip label="¿Qué es Activada?" testId="activation-definition" placement="end">
          Activada es una definición provisional: completó el onboarding y tiene al menos un registro de ciclo o una conversación con Lila. El backend aún no calcula la regla del equipo.
        </DefinitionTip>
      }
    >
      <ol className="grid grid-cols-2 gap-x-3 gap-y-4 @xl:grid-cols-5" data-testid="user-activation-steps">
        {steps.map((step) => (
          <li key={step.key} className="flex min-w-0 flex-col gap-2" data-testid={`activation-step-${step.key}`} data-state={step.state}>
            <span className={`h-1 w-full rounded-full ${BAR_CLASSES[step.state]}`} aria-hidden="true" />
            <span className={`type-body-sm flex gap-1 ${TEXT_CLASSES[step.state]}`}>
              <span aria-hidden="true">{ICONS[step.state]}</span>
              <span className="sr-only">{STATE_WORDS[step.state]}</span>
              <span className="min-w-0 break-words">{step.label}</span>
            </span>
          </li>
        ))}
      </ol>
      {hasPendingOnboarding(user.stage) && (
        <p className="type-body-sm text-text-secondary" data-testid="user-panel-onboarding-note">
          Todavía no completó el onboarding
        </p>
      )}
    </SummaryCard>
  );
}
