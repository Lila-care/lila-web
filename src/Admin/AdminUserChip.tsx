import { useAuth } from "@/auth/AuthContext";
import { describeAdminRole, initialsOf } from "@/Admin/adminUser";
import logOutIcon from "@/assets/backoffice/log-out.svg";

interface AdminUserChipProps {
  logoutLabel: string;
  loggingOut: boolean;
  onLogout: () => void;
}

// Who is signed in (from the session's ID token) plus the logout button. The rail (md) has
// room for the avatar and the button only.
export function AdminUserChip({
  logoutLabel,
  loggingOut,
  onLogout,
}: AdminUserChipProps) {
  const { name, email, roles } = useAuth();
  const displayName = name || email || "";

  return (
    <div
      className="flex flex-col items-center gap-2.5 border-t border-admin-border-subtle pt-4 lg:flex-row lg:pr-1 lg:pl-2"
      data-testid="admin-user-chip"
    >
      <span
        className="type-admin-badge flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-brand-light text-primary"
        aria-hidden="true"
      >
        {initialsOf(displayName)}
      </span>
      <span className="hidden min-w-0 flex-1 flex-col lg:flex">
        <span
          className="type-admin-label truncate text-text-primary"
          title={displayName}
        >
          {displayName}
        </span>
        <span className="type-admin-caption text-text-muted">
          {describeAdminRole(roles)}
        </span>
      </span>
      <button
        type="button"
        onClick={onLogout}
        disabled={loggingOut}
        aria-label={logoutLabel}
        title={logoutLabel}
        className="flex size-9 shrink-0 items-center justify-center rounded-md border border-admin-border-subtle disabled:opacity-60"
        data-testid="logout-button"
      >
        <img src={logOutIcon} alt="" width={20} height={20} />
      </button>
    </div>
  );
}
