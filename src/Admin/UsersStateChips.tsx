import { formatCount } from "@/Admin/dashboardFormat";
import { FilterChip } from "@/Admin/ledger/FilterChip";
import type { UsersTotals } from "@/Admin/useUsersStateCounts";
import {
  STATE_LABELS,
  USERS_STATE_KEYS,
  type UsersStateKey,
} from "@/Admin/usersStates";

interface UsersStateChipsProps {
  totals: UsersTotals | null;
  selected: UsersStateKey | null;
  // null = "Todas": clears the state filter.
  onSelect: (key: UsersStateKey | null) => void;
}

function withCount(label: string, count: number | null | undefined): string {
  return typeof count === "number" ? `${label} · ${formatCount(count)}` : label;
}

// Figma chips row: "Todas" + one chip per state with its count. The active chip shows a ×;
// pressing it (or "Todas") clears the state filter.
export function UsersStateChips({ totals, selected, onSelect }: UsersStateChipsProps) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado" data-testid="users-chips">
      <FilterChip
        label={withCount("Todas", totals?.total)}
        active={selected === null}
        removable={false}
        onToggle={() => onSelect(null)}
        testId="users-chip-all"
      />
      {USERS_STATE_KEYS.map((key) => (
        <FilterChip
          key={key}
          label={withCount(STATE_LABELS[key], totals?.[key])}
          active={selected === key}
          onToggle={() => onSelect(selected === key ? null : key)}
          testId={`users-chip-${key}`}
        />
      ))}
    </div>
  );
}
