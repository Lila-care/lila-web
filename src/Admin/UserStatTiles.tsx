import type { DashboardUserDetailDto } from "@/api/users";
import { formatCount } from "@/Admin/dashboardFormat";
import { buildUserStats, type UserStat } from "@/Admin/userDetailFormat";

function StatNote({ note }: { note: NonNullable<UserStat["note"]> }) {
  return (
    <>
      {note.highlight && (
        <span className="text-status-success">{note.highlight}</span>
      )}
      <span className="text-text-muted">{note.text}</span>
    </>
  );
}

export function UserStatTiles({ user }: { user: DashboardUserDetailDto }) {
  return (
    <dl className="grid gap-6 sm:grid-cols-3">
      {buildUserStats(user).map(({ id, label, value, note }) => (
        <div
          key={id}
          className="flex min-w-0 flex-col items-center gap-2 px-4 py-1 text-center md:px-6"
          data-testid={`user-stat-${id}`}
        >
          <dt className="type-admin-caption text-text-muted">{label}</dt>
          <dd
            className="type-admin-display text-brand-dark"
            data-testid={`user-stat-${id}-value`}
          >
            {value === null ? "—" : formatCount(value)}
          </dd>
          {note && (
            <dd
              className="type-admin-caption flex flex-wrap justify-center gap-1"
              data-testid={`user-stat-${id}-note`}
            >
              <StatNote note={note} />
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
