import type { DashboardUserDetailDto } from "@/api/users";
import { UserProfilePanel } from "@/Admin/UserProfilePanel";
import { UserStatTiles } from "@/Admin/UserStatTiles";
import { UserSubscriptionPanel } from "@/Admin/UserSubscriptionPanel";
import { UserTimelinePanel } from "@/Admin/UserTimelinePanel";
import { UserPaymentsPanel } from "@/Admin/UserPaymentsPanel";
import lockIcon from "@/assets/backoffice/lock.svg";

const PRIVACY_NOTE =
  "Por privacidad, este panel solo muestra actividad. El contenido de sus registros, su diario y sus conversaciones con Lila no es visible para el equipo.";

export function UserDetailContent({ user }: { user: DashboardUserDetailDto }) {
  return (
    <>
      <UserProfilePanel user={user} />
      <UserStatTiles user={user} />
      <div className="flex min-w-0 flex-col gap-5 xl:flex-row">
        <UserSubscriptionPanel user={user} />
        <UserTimelinePanel user={user} />
      </div>
      {user.payments && <UserPaymentsPanel payments={user.payments} />}
      <div className="flex items-center gap-3 rounded-lg bg-surface-subtle px-4 py-3.5">
        <img src={lockIcon} alt="" width={20} height={20} />
        <p
          className="type-admin-body min-w-0 flex-1 text-text-secondary"
          data-testid="user-detail-privacy"
        >
          {PRIVACY_NOTE}
        </p>
      </div>
    </>
  );
}
