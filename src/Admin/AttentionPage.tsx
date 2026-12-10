import { useMemo } from "react";
import { Skeleton } from "@lila-care/design-system";
import AdminLayout from "@/Admin/AdminLayout";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { AttentionGroupsCard } from "@/Admin/AttentionGroupsCard";
import { AttentionReasonKpis } from "@/Admin/AttentionReasonKpis";
import { UserDetailBreadcrumb } from "@/Admin/UserDetailBreadcrumb";
import { UserDetailPage } from "@/Admin/UserDetailPage";
import {
  ATTENTION_PAGE_LIMIT,
  countFlaggedUsers,
  describeAttentionTotal,
  groupAttentionUsers,
} from "@/Admin/attentionGroups";
import { useAttentionUsers } from "@/Admin/useAttentionUsers";
import { useSelectedUser } from "@/Admin/useAdminUrl";
import { LedgerEmptyState } from "@/Admin/ledger/LedgerEmptyState";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { ADMIN_HOME_PATH } from "@/lib/adminRoles";

const CRUMBS = [
  { label: "← Resumen", href: ADMIN_HOME_PATH },
  { label: "Requieren atención" },
];

function AttentionLoading() {
  return (
    <div
      className="flex flex-col gap-8"
      role="status"
      aria-label="Cargando las usuarias que requieren atención"
      data-testid="attention-page-loading"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-5" data-testid="attention-kpis-loading">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-sm bg-surface-brand-light" />
        ))}
      </div>
      <Skeleton
        className="h-72 w-full rounded-2xl bg-surface-brand-light"
        data-testid="attention-groups-loading"
      />
    </div>
  );
}

// Destination of "Ver todas →" in the Resumen's Requieren atención (Figma 1227:1799). The range
// selector of the frame is not drawn: the attention endpoint takes no range, so it would change
// nothing. The ficha opens in this same page (`?user=<id>`), keeping the list mounted.
export default function AttentionPage() {
  const { userId, hrefFor } = useSelectedUser();
  const { data, loading, error, refetch } = useAttentionUsers(ATTENTION_PAGE_LIMIT);
  const groups = useMemo(() => groupAttentionUsers(data), [data]);
  const total = countFlaggedUsers(groups);
  const loaded = !loading && !error;

  return (
    <AdminLayout>
      <div
        className="flex min-h-full flex-col gap-8 px-4 pt-6 pb-10 md:px-8 md:pt-8 lg:pt-10 lg:pr-10 lg:pb-16 lg:pl-10"
        data-testid="attention-page"
      >
        <div hidden={!!userId} className="flex flex-col gap-8">
          <div className="flex flex-col gap-1">
            <UserDetailBreadcrumb
              crumbs={CRUMBS}
              testId="attention-breadcrumb"
              backTestId="attention-back"
              replace={false}
            />
            <AdminPageHeader
              title="Requieren atención"
              subtitle={describeAttentionTotal(loaded ? total : null)}
            />
          </div>

          {loading && <AttentionLoading />}

          {!loading && error && (
            <LedgerError
              message="No pudimos cargar las usuarias que requieren atención."
              onRetry={refetch}
              testId="attention-page-error"
            />
          )}

          {loaded && total === 0 && (
            <div className="flex flex-col gap-8">
              <AttentionReasonKpis groups={groups} total={total} />
              <LedgerEmptyState
                title="Ninguna usuaria requiere atención ahora"
                description="Cuando una usuaria necesite una acción del equipo, aparecerá acá agrupada por motivo."
                testId="attention-page-empty"
              />
            </div>
          )}

          {loaded && total > 0 && (
            <div className="flex flex-col gap-8" data-testid="attention-page-content">
              <AttentionReasonKpis groups={groups} total={total} />
              <AttentionGroupsCard groups={groups} hrefFor={hrefFor} />
            </div>
          )}
        </div>
        {userId && <UserDetailPage userId={userId} />}
      </div>
    </AdminLayout>
  );
}
