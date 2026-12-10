import { LogOut, User } from "lucide-react";
import { displayNameFor, initialsFor } from "@/Admin/adminUserDisplay";

interface AdminUserChipProps {
  name: string | null;
  email: string | null;
  roleLabel: string | null;
  logoutLabel: string;
  loggingOut: boolean;
  onLogout: () => void;
}

// Sidebar foot. From lg: avatar + name + role + 36x36 bordered logout button (Figma 1213:15).
// On the rail (md) only the logout button remains, stacked icon over "Salir". The button is
// the same element in both shells, so `logout-button` stays unique.
export function AdminUserChip({
  name,
  email,
  roleLabel,
  logoutLabel,
  loggingOut,
  onLogout,
}: AdminUserChipProps) {
  const identity = { name, email };
  const initials = initialsFor(identity);
  return (
    <div
      className="flex flex-col items-center lg:flex-row lg:gap-2.5 lg:border-t lg:border-border-subtle lg:pt-4 lg:pr-1 lg:pb-2 lg:pl-2"
      data-testid="admin-user-chip"
    >
      <span
        className="type-label-md hidden size-9 shrink-0 items-center justify-center rounded-full bg-surface-brand-light text-brand-dark lg:flex"
        aria-hidden="true"
        data-testid="admin-user-avatar"
      >
        {initials || <User className="size-4" />}
      </span>
      <div className="hidden min-w-0 flex-1 flex-col lg:flex">
        <span
          className="truncate font-medium text-[13px] leading-5 text-text-primary"
          data-testid="admin-user-name"
        >
          {displayNameFor(identity)}
        </span>
        {roleLabel && (
          <span
            className="type-body-sm truncate text-text-muted"
            data-testid="admin-user-role"
          >
            {roleLabel}
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={onLogout}
        disabled={loggingOut}
        aria-label={logoutLabel}
        className="flex h-16 w-full flex-col items-center justify-center gap-1 disabled:opacity-60 lg:size-9 lg:w-9 lg:shrink-0 lg:rounded-[10px] lg:border lg:border-border-strong"
        data-testid="logout-button"
      >
        <LogOut
          className="size-5 shrink-0 text-teal-500 lg:text-brand-dark"
          aria-hidden="true"
        />
        <span className="type-caption text-surface-brand-light lg:hidden">
          Salir
        </span>
      </button>
    </div>
  );
}
