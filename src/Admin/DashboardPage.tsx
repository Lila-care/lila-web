import { useEffect, useRef, useState } from "react";
import AdminLayout from "@/Admin/AdminLayout";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { RangeSelector } from "@/Admin/RangeSelector";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { SummaryHealthBlock } from "@/Admin/SummaryHealthBlock";
import { SummaryWeeklyActiveCard } from "@/Admin/SummaryWeeklyActiveCard";
import { SummaryAttentionCard } from "@/Admin/SummaryAttentionCard";
import { SummaryFunnelCard } from "@/Admin/SummaryFunnelCard";
import { SummarySourcesCard } from "@/Admin/SummarySourcesCard";
import { SummaryRevenueBlock } from "@/Admin/SummaryRevenueBlock";
import TierSection from "@/Admin/TierSection";
import RecentUsersSection from "@/Admin/RecentUsersSection";
import EmailFeedbackSection from "@/Admin/EmailFeedbackSection";
import { UserDetailPanel } from "@/Admin/UserDetailPanel";
import { useSelectedUser } from "@/Admin/useAdminUrl";
import { SectionTitle } from "@/Admin/ledger/SectionTitle";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";

const SKELETON_SECTIONS = [
  { id: "health", title: "Salud de Lila" },
  { id: "attention", title: "Requieren atención" },
  { id: "funnel", title: "Embudo general" },
  { id: "revenue", title: "Ingresos" },
];

// Figma loading frames (314:754 / 314:1472): section titles stay, rows become flat lines.
function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-12" data-testid="dashboard-loading">
      {SKELETON_SECTIONS.map(({ id, title }) => (
        <div key={id} className="flex flex-col gap-2">
          <SectionTitle id={`skeleton-${id}`} title={title} />
          <LedgerSkeleton rows={3} />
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
  const hasError = !isInitialLoading && !!error;
  const { userId, hrefFor, close } = useSelectedUser();

  return (
    <AdminLayout navTone={hasError ? "neutral" : "default"}>
      <div
        className="flex min-h-full flex-col gap-12 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-16"
        data-testid="dashboard-page"
      >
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

        {/* Content stays at full opacity during a range refetch — the RangeSelector caption
            ("Actualizando…") is the only refetch signal (Ledger spec). Revenue/tier are global
            counts the BE doesn't scope by `days`, so they render whenever stats loaded, even
            if the range itself had no activity. */}
        {!isInitialLoading && !error && stats && (
          <div className="flex flex-col gap-10" data-testid="dashboard-content">
            <SummaryHealthBlock stats={stats} />
            <div className="grid min-w-0 gap-6 xl:grid-cols-[3fr_2fr]">
              <SummaryWeeklyActiveCard />
              <SummaryAttentionCard hrefFor={hrefFor} />
            </div>
            <div className="grid min-w-0 gap-6 xl:grid-cols-[3fr_2fr]">
              <SummaryFunnelCard stats={stats} />
              <SummarySourcesCard />
            </div>
            <SummaryRevenueBlock stats={stats} />
            <div className="min-w-0 md:max-w-79">
              <TierSection profileTiers={stats.profileTiers} />
            </div>
            <RecentUsersSection hrefFor={hrefFor} selectedUserId={userId} />
          </div>
        )}
        <EmailFeedbackSection />
        {userId && <UserDetailPanel userId={userId} onClose={close} />}
      </div>
    </AdminLayout>
  );
}

export default DashboardPage;
