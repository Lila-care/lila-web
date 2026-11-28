import type { DashboardUserDetailDto } from "@/api/users";
import { describeSubscriptionPanel } from "@/Admin/userDetailFormat";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { ROW_BORDER_CLASS } from "@/Admin/ledger/adminColumns";

export function UserSubscriptionPanel({
  user,
}: {
  user: DashboardUserDetailDto;
}) {
  const { subtitle, rows, emptyText } = describeSubscriptionPanel(user);

  return (
    <AdminPanel
      id="user-subscription"
      title="Suscripción"
      subtitle={subtitle}
      className="flex-1 py-6"
      testId="user-subscription-panel"
    >
      {emptyText && (
        <p
          className="type-admin-body pt-3 text-text-secondary"
          data-testid="user-subscription-empty"
        >
          {emptyText}
        </p>
      )}
      {rows.length > 0 && (
        <dl className="pt-3">
          {rows.map((row) => (
            <div
              key={row.id}
              className={`flex items-center justify-between gap-4 py-3 ${ROW_BORDER_CLASS}`}
              data-testid={`user-subscription-${row.id}`}
            >
              <dt className="type-admin-caption text-text-muted">
                {row.label}
              </dt>
              <dd className="type-admin-body-lg min-w-0 break-words text-right text-brand-dark">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </AdminPanel>
  );
}
