const FALLBACK_DISPLAY_NAME = "Mi cuenta";

interface SessionIdentity {
  name: string | null;
  email: string | null;
}

// Name from the session, then the e-mail, then a neutral label: never "undefined".
export function displayNameFor({ name, email }: SessionIdentity): string {
  const trimmedName = name?.trim();
  if (trimmedName) return trimmedName;
  const trimmedEmail = email?.trim();
  return trimmedEmail || FALLBACK_DISPLAY_NAME;
}

// Up to two initials from the first two words ("Zoleth Oliveros" -> "ZO"); an e-mail yields
// its first letter only. Empty when the identity is the fallback, so the avatar shows an icon.
export function initialsFor(identity: SessionIdentity): string {
  const display = displayNameFor(identity);
  if (display === FALLBACK_DISPLAY_NAME) return "";
  const source = display.includes("@") ? display.split("@")[0] : display;
  return source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}
