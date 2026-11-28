import { USERS_PAGE_SIZE, type useUsers } from "@/Admin/useUsers";
import { useSelectedUser, useUsersFilters } from "@/Admin/useAdminUrl";
import { hasActiveFilters } from "@/Admin/usersFilters";
import { UsersFilterBar } from "@/Admin/UsersFilterBar";
import { UsersTable } from "@/Admin/UsersTable";
import { UsersPagination } from "@/Admin/UsersPagination";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { TextButton } from "@/Admin/ledger/LedgerButton";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";

function UsersEmpty({
  filtered,
  onClear,
}: {
  filtered: boolean;
  onClear: () => void;
}) {
  if (!filtered) {
    return (
      <LedgerEmptyState
        testId="users-empty"
        title="Todavía no hay usuarias"
        description="Cuando alguien cree una cuenta en Lila, va a aparecer acá."
      />
    );
  }
  return (
    <LedgerEmptyState
      testId="users-no-results"
      title="Sin resultados"
      description="Ninguna usuaria coincide con los filtros aplicados."
      action={
        <TextButton onClick={onClear} data-testid="users-no-results-clear">
          Limpiar filtros
        </TextButton>
      }
    />
  );
}

// The "Usuarias" tab: URL-driven filters + table in the 4 states (loading, error, empty /
// no results, success). A row click opens the detail panel through `?user=`.
export function UsersListSection({
  users,
}: {
  users: ReturnType<typeof useUsers>;
}) {
  const { filters, setFilters, clearFilters } = useUsersFilters();
  const { hrefFor, userId } = useSelectedUser();
  const { data, total, totalPages, loading, error, refetch } = users;
  const hasRows = !loading && !error && data.length > 0;

  return (
    <div
      className="flex min-w-0 flex-col gap-6"
      data-testid="users-list-section"
    >
      <UsersFilterBar
        filters={filters}
        onChange={setFilters}
        onClear={clearFilters}
      />

      <AdminPanel
        id="users-table"
        title="Listado de usuarias"
        titleHidden
        className="pt-4 pb-2"
        testId="users-panel"
      >
        {loading && <LedgerSkeleton rows={8} testId="users-loading" />}
        {!loading && error && (
          <LedgerError message={error} onRetry={refetch} testId="users-error" />
        )}
        {!loading && !error && total === 0 && (
          <UsersEmpty
            filtered={hasActiveFilters(filters)}
            onClear={clearFilters}
          />
        )}
        {hasRows && (
          <UsersTable
            users={data}
            filters={filters}
            onChange={setFilters}
            hrefFor={hrefFor}
            selectedUserId={userId}
          />
        )}
      </AdminPanel>

      {hasRows && (
        <UsersPagination
          page={filters.page}
          pageSize={USERS_PAGE_SIZE}
          shown={data.length}
          total={total}
          totalPages={totalPages}
          onPage={(page) => setFilters({ page })}
        />
      )}
    </div>
  );
}
