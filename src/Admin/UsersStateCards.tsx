import { Skeleton } from "@lila-care/design-system";
import { formatCount, formatPercent } from "@/Admin/dashboardFormat";
import { KpiNavigable } from "@/Admin/ledger/KpiNavigable";
import { MissingValue } from "@/Admin/ledger/MissingValue";
import { SummarySection } from "@/Admin/SummaryLayout";
import type { UsersTotals } from "@/Admin/useUsersStateCounts";
import {
  STATE_CRITERIA,
  STATE_LABELS,
  STATE_VARIANT,
  USERS_STATE_KEYS,
  stateHref,
  type UsersStateKey,
} from "@/Admin/usersStates";

interface UsersStateCardsProps {
  // null while the counts load.
  totals: UsersTotals | null;
  selected: UsersStateKey | null;
}

function describeCard(key: UsersStateKey, count: number, total: number | null): string {
  const criteria = STATE_CRITERIA[key];
  // No total (or an empty base) means no percentage: a dash, not "0 %".
  if (total === null || total <= 0) return `— del total · ${criteria}`;
  return `${formatPercent(count / total)} del total · ${criteria}`;
}

function subtitleFor(selected: UsersStateKey | null, total: number | null): string {
  if (selected) {
    return `Filtro activo: ${STATE_LABELS[selected]} · toca otro estado para cambiar o «Todas» para ver la lista completa`;
  }
  const base = total === null ? "" : ` · los porcentajes son sobre ${formatCount(total)}`;
  return `Toca un estado para ver quiénes son${base}`;
}

// Figma "Estado de las usuarias" (1215:177 / 03*): five navigable cards. A card is a link only
// when its count loaded (the destination is the list filtered by that state); with a state
// selected the others fade and the selected one reads "Viendo esta lista ✓".
export function UsersStateCards({ totals, selected }: UsersStateCardsProps) {
  const loading = totals === null;
  return (
    <SummarySection
      id="users-states-title"
      title="Estado de las usuarias"
      subtitle={subtitleFor(selected, totals?.total ?? null)}
      testId="users-states"
    >
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {USERS_STATE_KEYS.map((key) => {
          const count = totals?.[key] ?? null;
          const available = count !== null;
          const value = loading ? (
            <Skeleton className="h-7 w-14 rounded-xs bg-surface-brand-light" />
          ) : available ? (
            formatCount(count)
          ) : (
            <MissingValue label="No disponible aún" />
          );
          return (
            <KpiNavigable
              key={key}
              status={STATE_VARIANT[key]}
              label={STATE_LABELS[key]}
              roomy
              value={value}
              description={
                available
                  ? describeCard(key, count, totals?.total ?? null)
                  : STATE_CRITERIA[key]
              }
              destinationLabel={available ? `Ver ${formatCount(count)} usuarias` : ""}
              href={available ? stateHref(key) : null}
              selected={selected === key}
              dimmed={selected !== null && selected !== key}
              fluid
              testId={`users-state-${key}`}
            />
          );
        })}
      </div>
    </SummarySection>
  );
}
