import { Bell, FileText, type LucideIcon } from "lucide-react";
import dashboardIcon from "@/assets/backoffice/nav-dashboard.svg";
import usersIcon from "@/assets/backoffice/nav-users.svg";
import formsIcon from "@/assets/backoffice/nav-forms.svg";
import contentIcon from "@/assets/backoffice/nav-content.svg";
import plansIcon from "@/assets/backoffice/nav-plans.svg";
import {
  ADMIN_HOME_PATH,
  CONTENT_HOME_PATH,
  canSeeAdminSection,
} from "@/lib/adminRoles";

export interface AdminNavLink {
  id: string;
  href: string;
  label: string;
  // Rail and bottom tab only: they leave ~53-80px per item, too narrow for a long label.
  shortLabel?: string;
  // A Figma icon asset (URL), or a lucide icon for sections the design doesn't draw.
  icon: string | LucideIcon;
}

export interface AdminNavGroup {
  id: string;
  // The home group has no heading in the design.
  label?: string;
  links: AdminNavLink[];
}

const NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "home",
    links: [
      {
        id: "dashboard",
        href: ADMIN_HOME_PATH,
        label: "Resumen",
        icon: dashboardIcon,
      },
    ],
  },
  {
    id: "users",
    label: "Usuarias",
    links: [
      { id: "users", href: "/admin/users", label: "Usuarias", icon: usersIcon },
      {
        id: "notifications",
        href: "/admin/notifications",
        label: "Notificaciones",
        shortLabel: "Avisos",
        icon: Bell,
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
        icon: formsIcon,
      },
      {
        id: "content",
        href: CONTENT_HOME_PATH,
        label: "Artículos de Aprende",
        shortLabel: "Aprende",
        icon: contentIcon,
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
        shortLabel: "Planes",
        icon: plansIcon,
      },
      {
        id: "reports",
        href: "/admin/reports",
        label: "Reportes",
        icon: FileText,
      },
    ],
  },
];

// A section the role cannot open is not listed; a group left empty disappears with it.
export function visibleNavGroups(roles: readonly string[]): AdminNavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    links: group.links.filter(({ href }) => canSeeAdminSection(roles, href)),
  })).filter((group) => group.links.length > 0);
}
