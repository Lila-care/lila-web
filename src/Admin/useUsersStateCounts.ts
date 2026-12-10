import { useMemo } from "react";
import {
  stateQuery,
  USERS_STATE_KEYS,
  type UsersStateKey,
} from "@/Admin/usersStates";
import {
  useUsersTotals,
  type Totals,
  type TotalsQueries,
} from "@/Admin/useUsersTotals";

export type UsersCountKey = UsersStateKey | "total";
export type UsersTotals = Totals<UsersCountKey>;

// Every state plus the whole base ("1.166 registradas", the denominator of the percentages).
export function useUsersStateCounts() {
  const queries = useMemo(() => {
    const entries = USERS_STATE_KEYS.map((key) => [key, stateQuery(key)] as const);
    return { total: {}, ...Object.fromEntries(entries) } as TotalsQueries<UsersCountKey>;
  }, []);
  return useUsersTotals(queries);
}
