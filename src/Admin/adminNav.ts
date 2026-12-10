import {
  BookOpen,
  Bell,
  Calendar,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  MessageCircle,
  Users,
} from "lucide-react";
import type { AdminNavLink } from "@/Admin/AdminNavItem";
import { CONTENT_HOME_PATH, canSeeAdminSection } from "@/lib/adminRoles";

export interface AdminNavGroup {
  id: string;
  // Absent for the ungrouped "Resumen" entry that opens the menu.
  label?: string;
  links: AdminNavLink[];
}

// Only routes that exist today. "Configuración" (no ticket) is left out on purpose: a menu
// entry without a page is a dead link.
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "overview",
    links: [
      {
        id: "dashboard",
        href: "/admin/dashboard",
        label: "Resumen",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    id: "users",
    label: "Usuarias",
    links: [
      { id: "users", href: "/admin/users", label: "Usuarias", icon: Users },
      {
        id: "reports",
        href: "/admin/reports",
        label: "Registros de ciclo",
        tabLabel: "Registros",
        icon: Calendar,
      },
      {
        id: "conversations",
        href: "/admin/conversations",
        label: "Conversaciones",
        tabLabel: "Chat",
        icon: MessageCircle,
      },
    ],
  },
  {
    id: "content",
    label: "Contenido",
    links: [
      {
        id: "forms",
        href: "/admin/forms",
        label: "Formularios",
        icon: ClipboardList,
      },
      {
        id: "content",
        href: CONTENT_HOME_PATH,
        label: "Artículos de Aprende",
        tabLabel: "Aprende",
        icon: BookOpen,
      },
      {
        id: "notifications",
        href: "/admin/notifications",
        label: "Notificaciones",
        tabLabel: "Avisos",
        icon: Bell,
      },
    ],
  },
  {
    id: "business",
    label: "Negocio",
    links: [
      {
        id: "plans",
        href: "/admin/plans",
        label: "Planes y pagos",
        tabLabel: "Planes",
        icon: CreditCard,
      },
    ],
  },
];

// Role filter applied per group: a group with no visible entry disappears with its label.
export function visibleAdminNavGroups(
  roles: readonly string[],
): AdminNavGroup[] {
  return ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter(({ href }) => canSeeAdminSection(roles, href)),
  })).filter((group) => group.links.length > 0);
}
