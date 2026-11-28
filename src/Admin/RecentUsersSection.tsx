import { Link } from "wouter";
import { cn } from "@lila-care/design-system";
import { useRecentUsers } from "@/Admin/useRecentUsers";
import type { DashboardUserListItemDto } from "@/api/users";
import { describeUserEmail, describeUserPlan } from "@/Admin/usersFormat";
import { formatLastActivity } from "@/Admin/dashboardFormat";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { AdminTableHeader, StackedRow } from "@/Admin/ledger/AdminTable";
import {
  RECENT_USERS_TABLE_COLUMNS,
  ROW_BORDER_CLASS,
  rowCellsClass,
} from "@/Admin/ledger/adminColumns";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import chevronIcon from "@/assets/backoffice/chevron-right.svg";

interface RowProps {
  user: DashboardUserListItemDto;
  href: string;
  selected: boolean;
}

function RecentUserRow({ user, href, selected }: RowProps) {
  const email = describeUserEmail(user);
  const plan = describeUserPlan(user);
  const lastActivity = formatLastActivity(user.lastActivityAt);

  return (
    <li className={ROW_BORDER_CLASS}>
      <Link
        href={href}
        aria-current={selected ? "true" : undefined}
        className={cn("block rounded-sm", selected && "bg-surface-brand-light")}
        data-testid="recent-user-row"
      >
        <StackedRow title={email} aside={plan} summary={lastActivity} />
        <span
          className={cn(rowCellsClass(RECENT_USERS_TABLE_COLUMNS), "min-h-13")}
        >
          <span className="type-admin-label min-w-0 break-words text-text-primary">
            {email}
          </span>
          <span className="type-admin-body min-w-0 break-words text-text-primary">
            {plan}
          </span>
          <span className="type-admin-body text-text-secondary">
            {lastActivity}
          </span>
          <img src={chevronIcon} alt="" width={20} height={20} />
        </span>
      </Link>
    </li>
  );
}

interface RecentUsersSectionProps {
  hrefFor: (userId: string) => string;
  selectedUserId: string | null;
}

function ViewAllLink() {
  return (
    <Link
      href="/admin/users"
      className="shrink-0 rounded-lg bg-button-secondary px-4 py-2"
      data-testid="recent-users-view-all"
    >
      <span className="type-body-md-strong text-primary">
        Ver todas las usuarias
      </span>
    </Link>
  );
}

// Fetches on its own (independent of the stats range): the latest sign-ups are not
// something scoped to 7/30/90 days.
function RecentUsersSection({
  hrefFor,
  selectedUserId,
}: RecentUsersSectionProps) {
  const { data, loading, error, refetch } = useRecentUsers();

  return (
    <AdminPanel
      id="recent-users"
      title="Usuarias recientes"
      subtitle="Últimas en registrarse · toca una fila para ver su ficha"
      action={<ViewAllLink />}
      className="pt-6 pb-2"
      testId="recent-users-section"
    >
      <div className="min-w-0 pt-4">
        {loading && <LedgerSkeleton rows={4} testId="recent-users-loading" />}

        {!loading && error && (
          <LedgerError
            message={error}
            onRetry={refetch}
            testId="recent-users-error"
          />
        )}

        {!loading && !error && data?.length === 0 && (
          <p
            className="type-admin-body py-4 text-text-secondary"
            data-testid="recent-users-empty"
          >
            Todavía no hay usuarias registradas.
          </p>
        )}

        {!loading && !error && data && data.length > 0 && (
          <>
            <AdminTableHeader columnsClass={RECENT_USERS_TABLE_COLUMNS}>
              <span>Usuaria</span>
              <span>Plan</span>
              <span>Última actividad</span>
              <span />
            </AdminTableHeader>
            <ul>
              {data.map((user) => (
                <RecentUserRow
                  key={user.userId}
                  user={user}
                  href={hrefFor(user.userId)}
                  selected={user.userId === selectedUserId}
                />
              ))}
            </ul>
          </>
        )}
      </div>
    </AdminPanel>
  );
}

export default RecentUsersSection;
