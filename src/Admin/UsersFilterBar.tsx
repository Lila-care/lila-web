import { SelectFilter } from "@/Admin/ledger/SelectFilter";
import { TextButton } from "@/Admin/ledger/LedgerButton";
import {
  FREE_PLAN_LABEL,
  INVITED_PLAN_LABEL,
  STAGE_FILTER_LABELS,
  USER_STAGES,
} from "@/Admin/usersFormat";
import {
  ACTIVITY_DAYS,
  hasActiveFilters,
  type UsersFilters,
} from "@/Admin/usersFilters";
import { usePlanOptions } from "@/Admin/usePlanOptions";
import type { UserStage } from "@/api/users";
import searchIcon from "@/assets/backoffice/search.svg";

// Radix Select rejects "" as an item value.
const ALL = "all";

const STAGE_OPTIONS = [
  { value: ALL, label: "Todas" },
  ...USER_STAGES.map((stage) => ({
    value: stage,
    label: STAGE_FILTER_LABELS[stage],
  })),
];

const ACTIVITY_OPTIONS = [
  { value: ALL, label: "Cualquiera" },
  ...ACTIVITY_DAYS.map((days) => ({
    value: String(days),
    label: `${days} días`,
  })),
];

function usePlanFilterOptions() {
  const paidPlans = usePlanOptions();
  return [
    { value: ALL, label: "Todos" },
    { value: "free", label: FREE_PLAN_LABEL },
    ...paidPlans.map((plan) => ({ value: plan.planId, label: plan.name })),
    { value: "invited", label: INVITED_PLAN_LABEL },
  ];
}

const fromOption = (value: string) => (value === ALL ? "" : value);

interface UsersFilterBarProps {
  filters: UsersFilters;
  onChange: (partial: Partial<UsersFilters>) => void;
  onClear: () => void;
}

// Email search + Plan / Etapa / Última actividad selects. Everything is URL state.
export function UsersFilterBar({
  filters,
  onChange,
  onClear,
}: UsersFilterBarProps) {
  const planOptions = usePlanFilterOptions();

  return (
    <div
      className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center"
      role="search"
      data-testid="users-filter-bar"
    >
      <label className="flex w-full min-w-0 items-center gap-2 rounded-md border border-admin-divider bg-surface-default px-3 py-2.5 focus-within:outline-2 focus-within:outline-primary xl:w-auto xl:flex-1">
        <span className="sr-only">Buscar por correo</span>
        <img src={searchIcon} alt="" width={20} height={20} />
        <input
          type="search"
          value={filters.search}
          onChange={(event) => onChange({ search: event.target.value })}
          placeholder="Buscar por correo"
          className="type-admin-body min-w-0 flex-1 bg-transparent text-text-primary placeholder:text-admin-placeholder focus:outline-none"
          data-testid="users-search"
        />
      </label>
      <SelectFilter
        label="Plan"
        value={filters.plan || ALL}
        options={planOptions}
        onChange={(value) => onChange({ plan: fromOption(value) })}
        testId="users-plan-filter"
      />
      <SelectFilter
        label="Etapa"
        value={filters.stage || ALL}
        options={STAGE_OPTIONS}
        onChange={(value) =>
          onChange({ stage: fromOption(value) as UserStage | "" })
        }
        testId="users-stage-filter"
      />
      <SelectFilter
        label="Última actividad"
        value={filters.activity ? String(filters.activity) : ALL}
        options={ACTIVITY_OPTIONS}
        onChange={(value) =>
          onChange({
            activity:
              ACTIVITY_DAYS.find((days) => String(days) === value) ?? null,
          })
        }
        testId="users-activity-filter"
      />
      {hasActiveFilters(filters) && (
        <TextButton
          onClick={onClear}
          className="self-start sm:self-center"
          data-testid="users-clear-filters"
        >
          Limpiar
        </TextButton>
      )}
    </div>
  );
}
