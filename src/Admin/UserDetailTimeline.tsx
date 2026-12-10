import type { DashboardUserDetailDto, TimelineMilestoneDto, TimelineMilestoneKey } from "@/api/users";
import { formatShortDateTime } from "@/Admin/dashboardFormat";
import { SummaryCard } from "@/Admin/SummaryLayout";

const EVENT_LABELS: Record<TimelineMilestoneKey, string> = {
  registered: "Se registró",
  confirmed: "Confirmó el correo",
  onboarding_started: "Empezó el onboarding",
  onboarding_question_reached: "Llegó a una pregunta del onboarding",
  onboarding_completed: "Completó el onboarding",
  first_cycle_report: "Hizo su primer registro de ciclo",
  first_conversation: "Tuvo su primera conversación con Lila",
  checkout_attempt: "Abrió el pago",
  subscription: "Se suscribió",
};

const DOT_CLASSES: Partial<Record<TimelineMilestoneKey, string>> = {
  first_conversation: "bg-brand-purple",
  checkout_attempt: "bg-status-warning-dot",
};

function describeEvent(milestone: TimelineMilestoneDto, user: DashboardUserDetailDto): string {
  if (milestone.key === "onboarding_question_reached" && milestone.detail) {
    const [current, total] = milestone.detail.split("/");
    if (current && total) return `Llegó a la pregunta ${current} de ${total}`;
  }
  if (milestone.key === "subscription" && user.summary.plan) {
    return `Se suscribió a ${user.summary.plan.name}`;
  }
  return EVENT_LABELS[milestone.key];
}

type ReachedMilestone = TimelineMilestoneDto & { reachedAt: string };

// Newest first, like the frame; only what happened (what is still missing is in the
// activation card).
function reachedEvents(user: DashboardUserDetailDto): ReachedMilestone[] {
  return user.timeline
    .filter((milestone): milestone is ReachedMilestone => !!milestone.reachedAt)
    .sort((a, b) => Date.parse(b.reachedAt) - Date.parse(a.reachedAt));
}

export function UserDetailTimeline({ user }: { user: DashboardUserDetailDto }) {
  const events = reachedEvents(user);
  return (
    <SummaryCard id="user-timeline-title" title="Línea de tiempo" subtitle="Eventos de la cuenta" testId="user-panel-timeline">
      {events.length === 0 ? (
        <p className="type-body-md text-text-secondary" data-testid="user-timeline-empty">
          Todavía no hay eventos registrados.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {events.map((event) => (
            <li
              key={event.key}
              className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-start gap-3"
              data-testid={`timeline-${event.key}`}
              data-state="done"
            >
              <span className="type-body-sm flex items-center gap-2 text-text-secondary">
                <span className={`size-2 shrink-0 rounded-full ${DOT_CLASSES[event.key] ?? "bg-brand-primary"}`} aria-hidden="true" />
                {formatShortDateTime(event.reachedAt)}
              </span>
              <span className="type-body-md min-w-0 break-words text-text-primary">{describeEvent(event, user)}</span>
            </li>
          ))}
        </ol>
      )}
    </SummaryCard>
  );
}
