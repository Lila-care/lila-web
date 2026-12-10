import { Skeleton } from "@lila-care/design-system";
import { useUserDetail } from "@/Admin/useUsers";
import type { DashboardUserDetailDto } from "@/api/users";
import { AdminPageHeader } from "@/Admin/AdminPageHeader";
import { formatShortDate } from "@/Admin/dashboardFormat";
import { LedgerError } from "@/Admin/ledger/LedgerError";
import { StatusBadge } from "@/Admin/ledger/StatusBadge";
import { UserDetailAccount } from "@/Admin/UserDetailAccount";
import { UserDetailActivation } from "@/Admin/UserDetailActivation";
import { UserDetailAllClear, UserDetailAlert } from "@/Admin/UserDetailAlert";
import { UserDetailBreadcrumb, type DetailCrumb } from "@/Admin/UserDetailBreadcrumb";
import { UserDetailContact } from "@/Admin/UserDetailContact";
import { UserDetailTimeline } from "@/Admin/UserDetailTimeline";
import { UserDetailUsage } from "@/Admin/UserDetailUsage";
import { UserNotificationSender } from "@/Admin/UserNotificationSender";
import { pickAlert } from "@/Admin/userDetailAlertRules";
import { useSelectedUser, useUsersFilters } from "@/Admin/useAdminUrl";
import { useDetailPageLifecycle } from "@/Admin/useDetailPageLifecycle";
import { describeLastActivity, rowStatus } from "@/Admin/usersRowModel";
import { ADMIN_ATTENTION_PATH, ADMIN_HOME_PATH } from "@/lib/adminRoles";
import { STATE_LABELS, stateFromFilters } from "@/Admin/usersStates";

const PRIVACY_NOTE =
  "Esta ficha solo muestra etapas, fechas y conteos. No incluye el contenido de las conversaciones ni las respuestas del formulario.";

function useCrumbs(): DetailCrumb[] {
  const { path, closeHref } = useSelectedUser();
  const { filters } = useUsersFilters();
  const ficha: DetailCrumb = { label: "Ficha" };
  if (path === ADMIN_ATTENTION_PATH) {
    return [
      { label: "← Resumen", href: ADMIN_HOME_PATH },
      { label: "Requieren atención", href: closeHref },
      ficha,
    ];
  }
  if (!path.startsWith("/admin/users")) {
    return [{ label: "← Resumen", href: closeHref }, ficha];
  }
  const state = stateFromFilters(filters);
  if (!state) return [{ label: "← Usuarias", href: closeHref }, ficha];
  return [
    { label: "← Usuarias", href: "/admin/users" },
    { label: STATE_LABELS[state], href: closeHref },
    ficha,
  ];
}

// "Premium · desde el 5 oct · última actividad hace 5 días". "Desde" is the subscription date
// when there is one; without it the signup date is the only start the data has.
function describeSubtitle(user: DashboardUserDetailDto): string {
  const subscribedAt = user.timeline.find((m) => m.key === "subscription")?.reachedAt;
  const plan = user.summary.plan?.name;
  const since = plan && subscribedAt
    ? `desde el ${formatShortDate(subscribedAt)}`
    : `registrada el ${formatShortDate(user.createdAt)}`;
  const last = describeLastActivity(user.lastActivityAt);
  return `${plan ?? "Sin plan"} · ${since} · ${last ? `última actividad ${last}` : "nunca ha entrado"}`;
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" role="status" aria-label="Cargando la ficha" data-testid="user-panel-loading">
      <Skeleton aria-hidden="true" className="h-20 w-full rounded-2xl bg-surface-brand-light" />
      <Skeleton className="h-48 w-full rounded-2xl bg-surface-brand-light" />
      <Skeleton className="h-32 w-full rounded-2xl bg-surface-brand-light" />
    </div>
  );
}

function DetailContent({ user }: { user: DashboardUserDetailDto }) {
  const alert = pickAlert(user);
  return (
    <>
      {alert ? <UserDetailAlert alert={alert} /> : <UserDetailAllClear />}
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_26.25rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <UserDetailUsage user={user} alertKind={alert?.kind ?? null} />
          <UserDetailActivation user={user} />
          <UserDetailTimeline user={user} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <UserDetailContact />
          <UserDetailAccount user={user} />
          <div className="min-w-0 rounded-2xl bg-surface-default p-6">
            <UserNotificationSender key={user.userId} userId={user.userId} email={user.email} />
          </div>
        </div>
      </div>
      <p className="type-caption border-t border-border-default pt-4 text-text-secondary" data-testid="user-panel-privacy">
        {PRIVACY_NOTE}
      </p>
    </>
  );
}

// Figma 04*: the ficha is a PAGE, not a side sheet. It lives at `?user=<id>` on whatever admin
// page is open; that page keeps its list mounted but hidden, so going back (breadcrumb, Escape,
// browser Back) returns to the same filters, data, scroll and focused row without refetching.
export function UserDetailPage({ userId }: { userId: string }) {
  const { user, loading, error, notFound, refetch } = useUserDetail(userId);
  const { close } = useSelectedUser();
  const crumbs = useCrumbs();
  const rootRef = useDetailPageLifecycle(close);

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="region"
      aria-label="Ficha de usuaria"
      className="flex min-w-0 flex-col gap-6 outline-none"
      data-testid="user-panel"
    >
      <div className="-mt-1 flex flex-col gap-1">
        <UserDetailBreadcrumb crumbs={crumbs} />
        <AdminPageHeader
          title={user ? (user.email ?? user.preferredName ?? "Sin email") : "Ficha de usuaria"}
          subtitle={user ? describeSubtitle(user) : undefined}
          actions={user && <StatusBadge variant={rowStatus(user)} />}
        />
      </div>

      {loading && <DetailSkeleton />}
      {!loading && error && (
        <LedgerError message={error} onRetry={refetch} testId="user-panel-error" />
      )}
      {!loading && notFound && (
        <p className="type-body-md text-text-secondary" data-testid="user-panel-not-found">
          No encontramos a esta usuaria.
        </p>
      )}
      {!loading && user && <DetailContent user={user} />}
    </div>
  );
}
