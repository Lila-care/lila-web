import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@lila-care/design-system";
import AdminLayout from "@/Admin/AdminLayout";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { RangeTabs } from "@/Admin/RangeTabs";
import { KpiStrip } from "@/Admin/KpiStrip";
import { buildKpis } from "@/Admin/kpiMetrics";
import RecentUsersSection from "@/Admin/RecentUsersSection";
import { WithUserDetail } from "@/Admin/WithUserDetail";
import { useSelectedUser } from "@/Admin/useAdminUrl";
import { AdminPageHeader, AdminPageShell } from "@/Admin/ledger/AdminPageShell";
import { LedgerError } from "@/Admin/ledger/LedgerError";

function KpiSkeleton() {
  return (
    <div
      className="grid gap-6 sm:grid-cols-3"
      data-testid="dashboard-loading"
      aria-hidden="true"
    >
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex flex-col items-center gap-2 py-1">
          <Skeleton className="h-4 w-28 rounded-xs bg-surface-brand-light" />
          <Skeleton className="h-10 w-20 rounded-xs bg-surface-brand-light" />
          <Skeleton className="h-4 w-36 rounded-xs bg-surface-brand-light" />
        </div>
      ))}
    </div>
  );
}

// Announces only on a range-change refetch, never on the very first mount (that would be
// redundant noise for screen reader users who just landed on the page).
function useRangeAnnouncement(rangeDays: number | undefined) {
  const [announcement, setAnnouncement] = useState("");
  const hasLoadedOnceRef = useRef(false);

  useEffect(() => {
    if (rangeDays === undefined) return;
    if (hasLoadedOnceRef.current) {
      setAnnouncement(`Mostrando datos de los últimos ${rangeDays} días.`);
    }
    hasLoadedOnceRef.current = true;
  }, [rangeDays]);

  return announcement;
}

function DashboardPage() {
  const {
    stats,
    days,
    setDays,
    isInitialLoading,
    isRefetching,
    error,
    refetch,
  } = useDashboardStats();
  const announcement = useRangeAnnouncement(stats?.range.days);
  const { hrefFor } = useSelectedUser();

  return (
    <AdminLayout>
      <WithUserDetail backLabel="Volver a Resumen">
        <AdminPageShell bottomGlowClass="top-[250.6px]" testId="dashboard-page">
          <AdminPageHeader
            title="Resumen"
            subtitle={`Cómo crecen y vuelven las usuarias de Lila en los últimos ${days} días`}
            actions={
              <div className="flex flex-wrap items-center gap-3">
                {isRefetching && (
                  <span
                    className="type-admin-caption text-text-muted"
                    data-testid="range-loading"
                  >
                    Actualizando…
                  </span>
                )}
                <RangeTabs
                  value={days}
                  onChange={setDays}
                  disabled={isInitialLoading}
                />
              </div>
            }
          />

          <div
            aria-live="polite"
            className="sr-only"
            data-testid="dashboard-live-region"
          >
            {announcement}
          </div>

          {isInitialLoading && <KpiSkeleton />}

          {!isInitialLoading && error && (
            <LedgerError
              message="No pudimos cargar el resumen."
              detail={error}
              onRetry={refetch}
              testId="dashboard-error"
            />
          )}

          {!isInitialLoading && !error && stats && (
            <KpiStrip kpis={buildKpis(stats)} days={stats.range.days} />
          )}

          <RecentUsersSection hrefFor={hrefFor} />
        </AdminPageShell>
      </WithUserDetail>
    </AdminLayout>
  );
}

export default DashboardPage;
