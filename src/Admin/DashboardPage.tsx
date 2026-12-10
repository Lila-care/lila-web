import { useEffect, useRef, useState } from "react";
import type { DashboardStatsDto } from "@/api/dashboard";
import AdminLayout from "@/Admin/AdminLayout";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { RangeSelector } from "@/Admin/RangeSelector";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import {
  SummaryBlockError,
  SummaryBlockLoading,
  SummaryBlocksLayout,
  type SummaryBlockKey,
} from "@/Admin/SummaryBlocks";
import { SummaryHealthBlock } from "@/Admin/SummaryHealthBlock";
import { SummaryWeeklyActiveCard } from "@/Admin/SummaryWeeklyActiveCard";
import { SummaryAttentionCard } from "@/Admin/SummaryAttentionCard";
import { SummaryFunnelCard } from "@/Admin/SummaryFunnelCard";
import { SummarySourcesCard } from "@/Admin/SummarySourcesCard";
import { SummaryRevenueBlock } from "@/Admin/SummaryRevenueBlock";
import TierSection from "@/Admin/TierSection";
import RecentUsersSection from "@/Admin/RecentUsersSection";
import EmailFeedbackSection from "@/Admin/EmailFeedbackSection";
import { UserDetailPage } from "@/Admin/UserDetailPage";
import { useSelectedUser } from "@/Admin/useAdminUrl";
import { LedgerError } from "@/Admin/ledger/LedgerError";

function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-8" data-testid="dashboard-loading">
      <SummaryBlocksLayout
        render={(key) => <SummaryBlockLoading blockKey={key} />}
      />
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

function renderBlock(
  key: SummaryBlockKey,
  stats: DashboardStatsDto,
  hrefFor: (userId: string) => string,
) {
  switch (key) {
    case "health":
      return <SummaryHealthBlock stats={stats} />;
    case "weekly":
      return <SummaryWeeklyActiveCard stats={stats} />;
    case "attention":
      return <SummaryAttentionCard hrefFor={hrefFor} />;
    case "funnel":
      return <SummaryFunnelCard stats={stats} />;
    case "sources":
      return <SummarySourcesCard />;
    case "revenue":
      return <SummaryRevenueBlock stats={stats} />;
  }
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
  const hasError = !isInitialLoading && !!error;
  const { userId, hrefFor } = useSelectedUser();

  return (
    <AdminLayout navTone={hasError ? "neutral" : "default"}>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="dashboard-page"
      >
        {/* The Resumen stays mounted (hidden) while a ficha is open, so going back is instant. */}
        <div hidden={!!userId} className="flex flex-col gap-8">
          <AdminPageHeader
            title="Resumen"
            subtitle="¿Cómo va Lila? Crecimiento, activación, retención e ingresos"
            actions={
              <RangeSelector
                value={days}
                onChange={setDays}
                disabled={isInitialLoading}
                loading={isRefetching}
              />
            }
          />

          <div
            aria-live="polite"
            className="sr-only"
            data-testid="dashboard-live-region"
          >
            {announcement}
          </div>

          {isInitialLoading && <DashboardSkeleton />}

          {hasError && (
            <LedgerError
              message="No pudimos cargar el dashboard."
              detail={error ?? undefined}
              onRetry={refetch}
              testId="dashboard-error"
            />
          )}
          {hasError && (
            <div className="flex flex-col gap-8" data-testid="dashboard-block-errors">
              <SummaryBlocksLayout
                render={(key) => (
                  <SummaryBlockError blockKey={key} onRetry={refetch} />
                )}
              />
            </div>
          )}

          {/* Content stays at full opacity during a range refetch — the RangeSelector caption
              ("Actualizando…") is the only refetch signal (Ledger spec). Revenue/tier are global
              counts the BE doesn't scope by `days`, so they render whenever stats loaded, even
              if the range itself had no activity. */}
          {!isInitialLoading && !error && stats && (
            <div className="flex flex-col gap-8" data-testid="dashboard-content">
              <SummaryBlocksLayout
                render={(key) => renderBlock(key, stats, hrefFor)}
              />
              <div className="min-w-0 md:max-w-79">
                <TierSection profileTiers={stats.profileTiers} />
              </div>
              <RecentUsersSection hrefFor={hrefFor} selectedUserId={userId} />
            </div>
          )}
          <EmailFeedbackSection />
        </div>
        {userId && <UserDetailPage userId={userId} />}
      </div>
    </AdminLayout>
  );
}

export default DashboardPage;
