import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { RangeSelector } from "@/Admin/RangeSelector";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { formatCount } from "@/Admin/dashboardFormat";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { SummaryCard } from "@/Admin/SummaryLayout";
import { UsersAdherenceCard } from "@/Admin/UsersAdherenceCard";
import { UsersCohortCard } from "@/Admin/UsersCohortCard";
import { UsersFunnelCard } from "@/Admin/UsersFunnelCard";
import { UsersStateCards } from "@/Admin/UsersStateCards";
import { UsersTemplateDisclosure } from "@/Admin/UsersTemplateDisclosure";
import { UsersListSection } from "@/Admin/UsersListSection";
import type { UsersTotals } from "@/Admin/useUsersStateCounts";

function StatsPlaceholder({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <SummaryCard id={id} title={title} testId={`${id}-placeholder`}>
      {children}
    </SummaryCard>
  );
}

// Unfiltered Usuarias (Figma 1215:177): state cards, funnel + adherence, cohort retention and
// the full list. The 7/30/90 selector drives the funnel and the retention (the stats range);
// the state counts and the list do not depend on it.
export function UsersIndexView({ totals }: { totals: UsersTotals | null }) {
  const { stats, days, setDays, isInitialLoading, isRefetching, error, refetch } =
    useDashboardStats();
  const registered = totals?.total;
  const subtitle = `${typeof registered === "number" ? `${formatCount(registered)} registradas · ` : ""}¿quién se está quedando y quién se está yendo?`;

  return (
    <>
      <AdminPageHeader
        title="Usuarias"
        subtitle={subtitle}
        actions={
          <RangeSelector
            value={days}
            onChange={setDays}
            disabled={isInitialLoading}
            loading={isRefetching}
          />
        }
      />
      <UsersStateCards totals={totals} selected={null} />

      {isInitialLoading && (
        <div className="grid min-w-0 gap-6 xl:grid-cols-[3fr_2fr]" data-testid="users-stats-loading">
          <StatsPlaceholder id="users-funnel-title" title="Embudo de activación">
            <LedgerSkeleton rows={6} label="Cargando el embudo de activación…" />
          </StatsPlaceholder>
          <StatsPlaceholder id="users-adherence-title" title="Adherencia">
            <LedgerSkeleton rows={4} label="Cargando la adherencia…" />
          </StatsPlaceholder>
        </div>
      )}
      {!isInitialLoading && error && (
        <LedgerError
          message="No pudimos cargar el embudo ni la retención."
          detail={error}
          onRetry={refetch}
          testId="users-stats-error"
        />
      )}
      {!isInitialLoading && stats && (
        <>
          <div className="grid min-w-0 gap-6 xl:grid-cols-[3fr_2fr]">
            <UsersFunnelCard stats={stats} />
            <UsersAdherenceCard />
          </div>
          <UsersCohortCard stats={stats} />
        </>
      )}

      <UsersListSection totals={totals} />
      <UsersTemplateDisclosure />
    </>
  );
}
