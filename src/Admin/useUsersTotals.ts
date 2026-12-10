import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { fetchUsersTotal, type UsersQuery } from "@/api/users";

export type TotalsQueries<K extends string> = Record<
  K,
  Omit<UsersQuery, "page" | "limit">
>;

// A total that failed to load is `null` (shown as "No disponible aún"), never a made-up 0.
export type Totals<K extends string> = Record<K, number | null>;

// Counts come from the `total` of one-row list pages, once per mount (the BE has no counts
// endpoint and each list call reads the whole user base, so this never follows the filters).
// Each count fails on its own.
export function useUsersTotals<K extends string>(
  queries: TotalsQueries<K> | null,
) {
  const { token } = useAuth();
  const key = JSON.stringify(queries);
  const stableQueries = useMemo(
    () => (key === "null" ? null : (JSON.parse(key) as TotalsQueries<K>)),
    [key],
  );
  const [state, setState] = useState<{
    totals: Totals<K> | null;
    settledFor: string | null;
  }>({ totals: null, settledFor: null });

  useEffect(() => {
    if (!token || !stableQueries) return;
    const controller = new AbortController();
    const keys = Object.keys(stableQueries) as K[];
    Promise.all(
      keys.map((name) =>
        fetchUsersTotal(token, stableQueries[name], controller.signal).catch(
          () => null,
        ),
      ),
    ).then((values) => {
      // An aborted run (new queries or unmount) resolves with nulls: ignore it.
      if (controller.signal.aborted) return;
      const totals = {} as Totals<K>;
      keys.forEach((name, index) => {
        totals[name] = values[index];
      });
      setState({ totals, settledFor: key });
    });
    return () => controller.abort();
  }, [token, stableQueries, key]);

  const loading = !!stableQueries && state.settledFor !== key;
  return { totals: state.settledFor === key ? state.totals : null, loading };
}
