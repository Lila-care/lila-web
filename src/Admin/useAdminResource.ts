import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/auth/AuthContext";

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

// One authenticated GET in the 4-state shape: data / loading / error + retry. `load` must be
// referentially stable (declare it at module level).
export function useAdminResource<T>(
  load: (token: string, signal: AbortSignal) => Promise<T>,
  errorMessage: string,
) {
  const { token } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    load(token, controller.signal)
      .then(setData)
      .catch((e: unknown) => {
        if (!isAbortError(e)) setError(errorMessage);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, load, errorMessage, reloadToken]);

  const refetch = useCallback(() => setReloadToken((t) => t + 1), []);

  return { data, loading, error, refetch };
}
