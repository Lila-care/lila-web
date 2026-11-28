import type { DashboardUserDetailDto } from "@/api/users";
import { describeMilestone, isStoppedHighlight } from "@/Admin/usersFormat";
import { milestoneTone, reachedMilestones } from "@/Admin/userDetailFormat";
import { formatBogotaDate } from "@/Admin/bogotaDate";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { TimelineItem } from "@/Admin/ledger/TimelineItem";

function ReachedList({ user }: { user: DashboardUserDetailDto }) {
  const reached = reachedMilestones(user.timeline);
  return (
    <ol>
      {reached.map((milestone, index) => (
        <TimelineItem
          key={milestone.key}
          testId={`timeline-${milestone.key}`}
          title={describeMilestone(milestone.key, milestone.detail)}
          date={formatBogotaDate(milestone.reachedAt)}
          tone={milestoneTone(milestone.key, index === 0)}
          isLast={index === reached.length - 1}
        />
      ))}
    </ol>
  );
}

// The milestones still missing, kept short below the journey; the one where onboarding stalled
// is called out.
function PendingList({ user }: { user: DashboardUserDetailDto }) {
  const pending = user.timeline.filter((m) => m.reachedAt === null);
  if (pending.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 border-t border-admin-divider pt-3">
      {pending.map((milestone) => {
        const stopped = isStoppedHighlight(milestone.key, user.stoppedAt);
        return (
          <li
            key={milestone.key}
            className="type-admin-caption flex flex-wrap justify-between gap-x-3 text-text-muted"
            data-testid={`timeline-${milestone.key}`}
            data-state={stopped ? "stopped" : "pending"}
          >
            <span>{describeMilestone(milestone.key, milestone.detail)}</span>
            <span className={stopped ? "type-admin-badge text-primary" : ""}>
              {stopped ? "Se detuvo acá" : "Aún no"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function UserTimelinePanel({ user }: { user: DashboardUserDetailDto }) {
  return (
    <AdminPanel
      id="user-timeline"
      title="Línea de tiempo"
      subtitle="Hitos de su recorrido en Lila"
      className="py-6 xl:w-105 xl:shrink-0"
      testId="user-timeline-panel"
    >
      <div className="pt-3">
        <ReachedList user={user} />
        <PendingList user={user} />
      </div>
    </AdminPanel>
  );
}
