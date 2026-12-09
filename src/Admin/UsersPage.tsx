import AdminLayout from "@/Admin/AdminLayout";
import { UserDetailPanel } from "@/Admin/UserDetailPanel";
import { UsersIndexView } from "@/Admin/UsersIndexView";
import { UsersSegmentView } from "@/Admin/UsersSegmentView";
import { useSelectedUser, useUsersFilters } from "@/Admin/useAdminUrl";
import { useUsersStateCounts } from "@/Admin/useUsersStateCounts";
import { stateFromFilters } from "@/Admin/usersStates";

// /admin/users (Figma 02 + 03*): the overview, or one state's view when the URL carries a
// state filter (?activity= or ?stage=unconfirmed|onboarding_in_progress).
function UsersPage() {
  const { filters } = useUsersFilters();
  const { userId, close } = useSelectedUser();
  const { totals } = useUsersStateCounts();
  const state = stateFromFilters(filters);

  return (
    <AdminLayout>
      <div
        className="flex min-h-full min-w-0 flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="users-page"
      >
        {state ? (
          <UsersSegmentView state={state} totals={totals} />
        ) : (
          <UsersIndexView totals={totals} />
        )}
        {userId && <UserDetailPanel userId={userId} onClose={close} />}
      </div>
    </AdminLayout>
  );
}

export default UsersPage;
