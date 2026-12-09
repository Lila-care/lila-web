import type { DashboardUserListItemDto } from "@/api/users";
import { UsersTableHeader } from "@/Admin/ledger/UsersTableHeader";
import { UsersTableRow } from "@/Admin/ledger/UsersTableRow";
import {
  describeLastActivity,
  describeOnboardingProgress,
  describeRowSubtitle,
  rowStatus,
} from "@/Admin/usersRowModel";

interface UsersTableProps {
  users: DashboardUserListItemDto[];
  hrefFor: (userId: string) => string;
}

// The table scrolls inside its own container below 1064px (Figma only exists at 1440) so the
// page never overflows. Adherence and contact have no backend data: dashes.
export function UsersTable({ users, hrefFor }: UsersTableProps) {
  const now = Date.now();
  return (
    <div className="min-w-0 overflow-x-auto" data-testid="users-table-scroll">
      <UsersTableHeader />
      <ul className="w-fit min-w-full" data-testid="users-list">
        {users.map((user) => {
          const progress = describeOnboardingProgress(user);
          return (
            <UsersTableRow
              key={user.userId}
              testId="user-row"
              email={user.email ?? "Sin email"}
              subtitle={describeRowSubtitle(user)}
              status={rowStatus(user, now)}
              onboardingDone={progress.filled}
              onboardingTotal={progress.segments}
              onboardingLabel={progress.label}
              adherence={null}
              lastActivity={describeLastActivity(user.lastActivityAt, now)}
              contactPending={null}
              href={hrefFor(user.userId)}
            />
          );
        })}
      </ul>
    </div>
  );
}
