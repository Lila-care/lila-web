import type { DashboardStatsDto } from "@/api/dashboard";
import AdminLayout from "@/Admin/AdminLayout";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { RangeSelector } from "@/Admin/RangeSelector";
import { useDashboardStats } from "@/Admin/useDashboardStats";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import {
  ConversationsBlockError,
  ConversationsBlockLoading,
  ConversationsBlocksLayout,
} from "@/Admin/ConversationsBlocks";
import type { ConversationsBlockKey } from "@/Admin/conversationsBlockKeys";
import { ConversationsUsageBlock } from "@/Admin/ConversationsUsageBlock";
import { ConversationsWeeklyCard } from "@/Admin/ConversationsWeeklyCard";
import { ConversationsFunnelCard } from "@/Admin/ConversationsFunnelCard";
import { ConversationsUnavailableCard } from "@/Admin/ConversationsUnavailableCards";

function renderBlock(key: ConversationsBlockKey, stats: DashboardStatsDto) {
  switch (key) {
    case "usage":
      return <ConversationsUsageBlock stats={stats} />;
    case "weekly":
      return <ConversationsWeeklyCard stats={stats} />;
    case "funnel":
      return <ConversationsFunnelCard stats={stats} />;
    default:
      return <ConversationsUnavailableCard blockKey={key} />;
  }
}

function ConversationsPage() {
  const { stats, days, setDays, isInitialLoading, isRefetching, error, refetch } =
    useDashboardStats();
  const hasError = !isInitialLoading && !!error;

  return (
    <AdminLayout navTone={hasError ? "neutral" : "default"}>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="conversations-page"
      >
        <AdminPageHeader
          title="Conversaciones"
          subtitle="¿Lila le está sirviendo a la gente? · temas solo en agregado, nunca el contenido"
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
          <div className="flex flex-col gap-8" data-testid="conversations-loading">
            <ConversationsBlocksLayout
              render={(key) => <ConversationsBlockLoading blockKey={key} />}
            />
          </div>
        )}

        {hasError && (
          <>
            <LedgerError
              message="No pudimos cargar las conversaciones."
              detail={error ?? undefined}
              onRetry={refetch}
              testId="conversations-error"
            />
            <div className="flex flex-col gap-8" data-testid="conversations-block-errors">
              <ConversationsBlocksLayout
                render={(key) => (
                  <ConversationsBlockError blockKey={key} onRetry={refetch} />
                )}
              />
            </div>
          </>
        )}

        {!isInitialLoading && !error && stats && (
          <div className="flex flex-col gap-8" data-testid="conversations-content">
            <ConversationsBlocksLayout render={(key) => renderBlock(key, stats)} />
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default ConversationsPage;
