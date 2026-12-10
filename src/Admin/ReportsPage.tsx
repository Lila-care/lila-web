import type { DashboardStatsDto } from "@/api/dashboard";
import AdminLayout from "@/Admin/AdminLayout";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { RangeSelector } from "@/Admin/RangeSelector";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import {
  RecordsBlockError,
  RecordsBlockLoading,
  RecordsBlocksLayout,
} from "@/Admin/RecordsBlocks";
import type { RecordsBlockKey } from "@/Admin/recordsBlockKeys";
import { RecordsHabitBlock } from "@/Admin/RecordsHabitBlock";
import { RecordsWeeklyCard } from "@/Admin/RecordsWeeklyCard";
import { RecordsUnavailableCard } from "@/Admin/RecordsUnavailableCards";
import { RecordsDailyBreakdown } from "@/Admin/RecordsDailyBreakdown";

function renderBlock(key: RecordsBlockKey, stats: DashboardStatsDto) {
  switch (key) {
    case "habit":
      return <RecordsHabitBlock stats={stats} />;
    case "weekly":
      return <RecordsWeeklyCard stats={stats} />;
    default:
      return <RecordsUnavailableCard blockKey={key} />;
  }
}

function ReportsPage() {
  const { stats, days, setDays, isInitialLoading, isRefetching, error, refetch } =
    useDashboardStats();
  const hasError = !isInitialLoading && !!error;

  return (
    <AdminLayout navTone={hasError ? "neutral" : "default"}>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="reports-page"
      >
        <AdminPageHeader
          title="Registros de ciclo"
          subtitle="¿Se está formando el hábito de registrar? · datos de salud solo en agregado"
          actions={
            <RangeSelector
              value={days}
              onChange={setDays}
              disabled={isInitialLoading}
              loading={isRefetching}
            />
          }
        />

        {isInitialLoading && (
          <div className="flex flex-col gap-8" data-testid="reports-loading">
            <RecordsBlocksLayout
              render={(key) => <RecordsBlockLoading blockKey={key} />}
            />
          </div>
        )}

        {hasError && (
          <>
            <LedgerError
              message="No pudimos cargar los registros de ciclo."
              detail={error ?? undefined}
              onRetry={refetch}
              testId="reports-error"
            />
            <div className="flex flex-col gap-8" data-testid="records-block-errors">
              <RecordsBlocksLayout
                render={(key) => (
                  <RecordsBlockError blockKey={key} onRetry={refetch} />
                )}
              />
            </div>
          </>
        )}

        {!isInitialLoading && !error && stats && (
          <div className="flex flex-col gap-8" data-testid="records-content">
            <RecordsBlocksLayout render={(key) => renderBlock(key, stats)} />
            <RecordsDailyBreakdown stats={stats} />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default ReportsPage;
