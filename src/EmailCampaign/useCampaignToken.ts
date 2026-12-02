import { useEffect, useState } from "react";

/**
 * The email link carries an opaque signed token. It is read once into component memory (never
 * decoded, shown or logged) and then removed from the address bar so it doesn't leak through the
 * browser history or the Referer header.
 */
export function useCampaignToken(): string | null {
  const [token] = useState<string | null>(() => {
    const value = new URLSearchParams(window.location.search).get("t");
    return value && value.trim() ? value : null;
  });

  useEffect(() => {
    // Idempotent on purpose: StrictMode runs effects twice.
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }, []);

  return token;
}
