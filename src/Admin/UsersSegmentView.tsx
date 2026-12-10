import { Link } from "wouter";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { formatCount } from "@/Admin/dashboardFormat";
import { UsersListSection } from "@/Admin/UsersListSection";
import { UsersSegmentSummary } from "@/Admin/UsersSegmentSummary";
import { UsersStateCards } from "@/Admin/UsersStateCards";
import type { UsersTotals } from "@/Admin/useUsersStateCounts";
import { STATE_DEFINITIONS, STATE_LABELS, type UsersStateKey } from "@/Admin/usersStates";

interface UsersSegmentViewProps {
  state: UsersStateKey;
  totals: UsersTotals | null;
}

// Filtered Usuarias (Figma 03*): breadcrumb "← Usuarias / <Estado>", the state as title, the
// five cards with the active one highlighted, the segment summary and the filtered list.
export function UsersSegmentView({ state, totals }: UsersSegmentViewProps) {
  const count = totals?.[state] ?? null;
  const subtitle = `${count === null ? "Usuarias" : `${formatCount(count)} usuarias`} ${STATE_DEFINITIONS[state]}`;
  return (
    <>
      <div className="flex flex-col gap-1">
        <nav aria-label="Breadcrumb" data-testid="users-breadcrumb">
          <ol className="type-body-sm flex flex-wrap items-center gap-2 text-text-secondary">
            <li>
              <Link
                href="/admin/users"
                className="rounded-xs focus-visible:outline-2 focus-visible:outline-teal-700"
              >
                {/* Color on the child: index.css has an unlayered `a:hover { color }`. */}
                <span className="text-brand-primary">← Usuarias</span>
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{STATE_LABELS[state]}</li>
          </ol>
        </nav>
        <AdminPageHeader title={STATE_LABELS[state]} subtitle={subtitle} />
      </div>
      <UsersStateCards totals={totals} selected={state} />
      <UsersSegmentSummary state={state} count={count} />
      <UsersListSection totals={totals} />
    </>
  );
}
