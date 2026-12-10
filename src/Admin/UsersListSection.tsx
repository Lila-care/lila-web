import { Button } from "@lila-care/design-system";
import { useUsers, USERS_PAGE_SIZE } from "@/Admin/useUsers";
import { useSelectedUser, useUsersFilters } from "@/Admin/useAdminUrl";
import { hasActiveFilters } from "@/Admin/usersFilters";
import { UsersFilterBar, UsersSearchInput } from "@/Admin/UsersFilterBar";
import { UsersStateChips } from "@/Admin/UsersStateChips";
import { UsersTable } from "@/Admin/UsersTable";
import { UsersListSkeleton } from "@/Admin/ledger/UsersListSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";
import { formatCount } from "@/Admin/dashboardFormat";
import type { UsersTotals } from "@/Admin/useUsersStateCounts";
import { filtersForState, stateFromFilters, type UsersStateKey } from "@/Admin/usersStates";
import { describeSort } from "@/Admin/usersSort";

const LIST_TITLES: Record<UsersStateKey, string> = {
  active: "Usuarias activas",
  at_risk: "Usuarias en riesgo",
  inactive: "Usuarias inactivas",
  onboarding: "Usuarias en onboarding",
  unconfirmed: "Usuarias sin confirmar",
};

interface UsersListSectionProps {
  totals: UsersTotals | null;
}

// "Todas las usuarias" card (Figma 1215:177 / 03*): chips + search, the table in the 4 states
// (loading, error, empty / no results, success) and pagination. Everything is URL state; a row
// opens the detail panel through `?user=`.
export function UsersListSection({ totals }: UsersListSectionProps) {
  const { filters, setFilters, clearFilters } = useUsersFilters();
  const { hrefFor } = useSelectedUser();
  const { data, total, totalPages, loading, error, refetch } = useUsers(filters);
  const state = stateFromFilters(filters);
  const filtered = hasActiveFilters(filters);
  const showEmpty = !loading && !error && total === 0;
  const ready = !loading && !error && data.length > 0;
  const first = (filters.page - 1) * USERS_PAGE_SIZE + 1;

  return (
    <section
      aria-labelledby="users-list-title"
      className="flex min-w-0 flex-col gap-5 rounded-2xl bg-surface-default p-6"
      data-testid="users-list-section"
    >
      <div className="flex flex-col gap-1">
        <h2 id="users-list-title" className="font-[Poppins] text-lg leading-7 font-semibold text-brand-dark">
          {state ? LIST_TITLES[state] : "Todas las usuarias"}
        </h2>
        <p className="type-body-sm text-text-secondary" data-testid="users-list-subtitle">
          {!loading && !error && `${formatCount(total)} ${total === 1 ? "resultado" : "resultados"} · `}
          {loading || error ? "Ordenadas" : "ordenadas"} por {describeSort(filters.sort, filters.order)} ·
          adherencia y contacto: No disponible aún
        </p>
      </div>

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <UsersStateChips
          totals={totals}
          selected={state}
          onSelect={(key) => setFilters(filtersForState(key))}
        />
        <div className="flex flex-wrap items-center gap-3">
          {state && (
            <button
              type="button"
              disabled
              title="No disponible aún"
              className="type-label-md px-1 text-brand-primary opacity-50"
              data-testid="users-export"
            >
              Exportar
            </button>
          )}
          <UsersSearchInput filters={filters} onChange={setFilters} />
        </div>
      </div>

      <UsersFilterBar filters={filters} onChange={setFilters} onClear={clearFilters} />

      {loading && <UsersListSkeleton rows={8} testId="users-loading" />}
      {!loading && error && <LedgerError message={error} onRetry={refetch} testId="users-error" />}

      {showEmpty && filtered && (
        <LedgerEmptyState
          testId="users-no-results"
          title="Sin resultados"
          description="Ninguna usuaria coincide con los filtros aplicados."
          action={
            <button
              type="button"
              onClick={clearFilters}
              className="type-body-md rounded-xs text-teal-700 underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-teal-700"
              data-testid="users-no-results-clear"
            >
              Limpiar filtros
            </button>
          }
        />
      )}
      {showEmpty && !filtered && (
        <LedgerEmptyState
          testId="users-empty"
          title="Todavía no hay usuarias"
          description="Cuando alguien cree una cuenta en Lila, va a aparecer acá."
        />
      )}

      {ready && <UsersTable users={data} hrefFor={hrefFor} />}

      {ready && (
        <div className="flex flex-wrap items-center justify-between gap-3" data-testid="users-pagination">
          <p className="type-body-sm text-text-secondary" aria-live="polite" data-testid="users-count">
            Mostrando {formatCount(first)}–{formatCount(first + data.length - 1)} de {formatCount(total)}
          </p>
          <nav aria-label="Paginación" className="flex items-center gap-2">
            <span className="sr-only">
              Página {filters.page} de {totalPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={filters.page <= 1}
              onClick={() => setFilters({ page: filters.page - 1 })}
              className="rounded-sm border-0 bg-surface-brand-light text-brand-primary hover:bg-surface-brand-medium disabled:bg-surface-muted disabled:text-text-muted disabled:opacity-100"
              data-testid="users-prev-page"
            >
              Anterior
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={filters.page >= totalPages}
              onClick={() => setFilters({ page: filters.page + 1 })}
              className="rounded-sm border-0 bg-surface-brand-light text-brand-primary hover:bg-surface-brand-medium disabled:bg-surface-muted disabled:text-text-muted disabled:opacity-100"
              data-testid="users-next-page"
            >
              Siguiente
            </Button>
          </nav>
        </div>
      )}
    </section>
  );
}
