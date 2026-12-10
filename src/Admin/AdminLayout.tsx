import { Fragment, ReactNode, useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/auth/AuthContext";
import {
  AdminNavItem,
  AdminTabItem,
  type AdminNavTone,
} from "@/Admin/AdminNavItem";
import { AdminUserChip } from "@/Admin/AdminUserChip";
import { visibleAdminNavGroups } from "@/Admin/adminNav";
import { adminRoleLabel } from "@/lib/adminRoles";

interface AdminLayoutProps {
  children: ReactNode;
  // "neutral" drops the teal active mark — Figma error state (314:1172) keeps the nav quiet
  // while the page reports a failure.
  navTone?: AdminNavTone;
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

// Sidebar (lg): seal + "Lila" + "Admin" pill, per Figma 1213:15. Rail (80px): no room for the
// seal or the pill, just "Lila" in light text over the dark rail.
function Wordmark() {
  return (
    <div className="flex items-center justify-center gap-2 lg:justify-start lg:px-2.5">
      <img
        src="/sello_vinotinto.svg"
        alt=""
        className="hidden size-8 shrink-0 lg:block"
      />
      <span className="type-h4-strong text-text-on-brand lg:font-[Poppins] lg:text-[17px] lg:leading-6 lg:font-medium lg:text-brand-dark">
        Lila
      </span>
      <span className="type-label-md hidden rounded-full bg-surface-brand-light px-2 text-brand-primary lg:ml-1 lg:inline">
        Admin
      </span>
    </div>
  );
}

// Three shells from one layout: ≥lg sidebar 248px (Figma 1213:15), md rail 80px (icon over
// label), <md bottom tab bar. Applies to every admin page.
export default function AdminLayout({
  children,
  navTone = "default",
}: AdminLayoutProps) {
  const [location] = useLocation();
  const { roles, name, email } = useAuth();
  const { loggingOut, handleLogout } = useAdminLogout();
  const groups = visibleAdminNavGroups(roles);
  const visibleLinks = groups.flatMap((group) => group.links);
  const isActive = (href: string) => location.startsWith(href);
  const logoutLabel = loggingOut ? "Cerrando sesión..." : "Cerrar sesión";

  return (
    <div className="flex min-h-screen w-full bg-surface-warm">
      {/* The <aside> stretches with the page so its background always covers the full height;
          the inner column is what sticks to the viewport while scrolling. No z-index needed:
          nothing in it overlays page content. */}
      <aside
        className="hidden min-h-screen shrink-0 self-stretch bg-nav-background md:block md:w-20 lg:w-62 lg:border-r lg:border-border-subtle lg:bg-surface-default"
        data-testid="admin-sidebar"
      >
        <div className="sticky top-0 flex h-screen flex-col gap-8 py-8 lg:gap-6 lg:px-4 lg:pt-6 lg:pb-5">
          <Wordmark />
          <nav aria-label="Administración" className="flex flex-col lg:gap-1">
            {groups.map((group) => (
              <Fragment key={group.id}>
                {group.label && (
                  <p
                    className="type-nav-group hidden px-3 pt-4 pb-1 text-text-muted lg:block"
                    data-testid={`nav-group-${group.id}`}
                  >
                    {group.label}
                  </p>
                )}
                {group.links.map((link) => (
                  <AdminNavItem
                    key={link.id}
                    link={link}
                    active={isActive(link.href)}
                    tone={navTone}
                  />
                ))}
              </Fragment>
            ))}
          </nav>
          <div className="flex-1" />
          <AdminUserChip
            name={name}
            email={email}
            roleLabel={adminRoleLabel(roles)}
            logoutLabel={logoutLabel}
            loggingOut={loggingOut}
            onLogout={handleLogout}
          />
        </div>
      </aside>

      {/* `min-w-0` — flex item; without it a wide child (table) refuses to shrink and pushes
          the page past the viewport. Below md the bottom padding clears the fixed tab bar
          (64px + iOS safe area) so it never covers the last row. The glow sits behind the
          content in the top-right corner and is clipped by its own wrapper. */}
      <main className="relative flex min-w-0 flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden"
          aria-hidden="true"
        >
          <div
            className="bg-admin-glow absolute -top-40 -right-40 h-175 w-225 max-w-full"
            data-testid="admin-bg-glow"
          />
        </div>
        <div className="relative min-w-0 flex-1">{children}</div>
        {/* Figma 375 has no top bar: logout is a text link at the end of the content. */}
        <div className="relative mx-4 border-t border-border-default py-4 md:hidden">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="type-body-md text-text-secondary underline-offset-2 hover:underline disabled:opacity-60"
            data-testid="logout-button-mobile"
          >
            {logoutLabel}
          </button>
        </div>
      </main>

      <nav
        aria-label="Administración"
        className="fixed inset-x-0 bottom-0 z-20 flex bg-nav-background pb-[env(safe-area-inset-bottom)] md:hidden"
        data-testid="admin-tab-bar"
      >
        {visibleLinks.map((link) => (
          <AdminTabItem
            key={link.id}
            link={link}
            active={isActive(link.href)}
            tone={navTone}
          />
        ))}
      </nav>
    </div>
  );
}
