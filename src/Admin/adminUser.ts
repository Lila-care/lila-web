import { hasAdminRole, hasMedicalReviewerRole } from "@/lib/adminRoles";

export function describeAdminRole(roles: readonly string[]): string {
  if (hasAdminRole(roles)) return "Administradora";
  return hasMedicalReviewerRole(roles) ? "Revisora médica" : "";
}

// "Ana Gómez" → "AG"; an email uses its local part ("ana.gomez@x.co" → "AG").
export function initialsOf(nameOrEmail: string): string {
  return nameOrEmail
    .split("@")[0]
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}
