import { ReactNode, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/auth/AuthContext";
import { AdminNavItem, AdminTabItem } from "@/Admin/AdminNavItem";
import { AdminUserChip } from "@/Admin/AdminUserChip";
import { visibleNavGroups, type AdminNavGroup } from "@/Admin/adminNav";
import lilaMark from "@/assets/backoffice/lila-mark.svg";

interface AdminLayoutProps {
  children: ReactNode;
}

function useAdminLogout() {
  const { logout } = useAuth();
  const [, navigate] = useLocation();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      // `logout()` already navigates to /chat — but the admin panel's own login screen is
      // /admin, so send the user there instead of the public chat landing page.
      navigate("/admin");
    } finally {
      setLoggingOut(false);
    }
  };

  return { loggingOut, handleLogout };
}

function Brand() {
  return (
    <div className="flex items-center justify-center gap-2.5 pb-5 lg:justify-start lg:pl-2">
      <img src={lilaMark} alt="" width={32} height={32} />
      <span className="type-admin-heading hidden text-brand-dark lg:inline">
        Lila
      </span>
      <span className="type-admin-badge hidden rounded-full bg-surface-brand-light px-2 py-0.5 text-primary lg:inline">
        Admin
      </span>
    </div>
  );
}

interface NavGroupProps {
  group: AdminNavGroup;
  isActive: (href: string) => boolean;
}

function NavGroup({ group, isActive }: NavGroupProps) {
  return (
    <div className="flex flex-col gap-0.5">
      {group.label && (
        <p className="type-admin-overline hidden pt-4 pb-1.5 pl-3 text-text-muted lg:block">
          {group.label}
        </p>
      )}
      {group.links.map((link) => (
        <AdminNavItem key={link.id} link={link} active={isActive(link.href)} />
      ))}
    </div>
  );
}

// Three shells from one layout: ≥lg sidebar 248px (Figma Admin v4), md rail 80px (icon over
// label), <md bottom tab bar. Applies to every admin page.
export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { roles } = useAuth();
  const { loggingOut, handleLogout } = useAdminLogout();
  const groups = visibleNavGroups(roles);
  const isActive = (href: string) => location.startsWith(href);
  const logoutLabel = loggingOut ? "Cerrando sesión..." : "Cerrar sesión";

  return (
    <div className="flex min-h-screen w-full bg-surface-warm">
      {/* The <aside> stretches with the page so its background always covers the full height;
          the inner column is what sticks to the viewport while scrolling. */}
      <aside
        className="hidden shrink-0 self-stretch border-r border-admin-border-subtle bg-surface-default md:block md:w-20 lg:w-62"
        data-testid="admin-sidebar"
      >
        <div className="sticky top-0 flex h-screen flex-col gap-1 px-2 pt-6 pb-5 lg:px-4">
          <Brand />
          <nav
            aria-label="Administración"
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto"
          >
            {groups.map((group) => (
              <NavGroup key={group.id} group={group} isActive={isActive} />
            ))}
          </nav>
          <AdminUserChip
            logoutLabel={logoutLabel}
            loggingOut={loggingOut}
            onLogout={handleLogout}
          />
        </div>
      </aside>

      {/* `min-w-0` — flex item; without it a wide child (table) refuses to shrink and pushes
          the page past the viewport. Below md the bottom padding clears the fixed tab bar
          (64px + iOS safe area) so it never covers the last row. */}
      <main className="flex min-w-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        {/* Below md there is no sidebar: logout is a text link at the end of the content. */}
        <div className="mx-4 border-t border-border-default py-4 md:hidden">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="type-admin-body text-text-secondary underline-offset-2 hover:underline disabled:opacity-60"
            data-testid="logout-button-mobile"
          >
            {logoutLabel}
          </button>
        </div>
      </main>

      <nav
        aria-label="Administración"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-admin-border-subtle bg-surface-default pb-[env(safe-area-inset-bottom)] md:hidden"
        data-testid="admin-tab-bar"
      >
        {groups
          .flatMap((group) => group.links)
          .map((link) => (
            <AdminTabItem
              key={link.id}
              link={link}
              active={isActive(link.href)}
            />
          ))}
      </nav>
    </div>
  );
}
