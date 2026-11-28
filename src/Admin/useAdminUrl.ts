import { useCallback, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import {
  DEFAULT_FILTERS,
  filtersToParams,
  parseUsersFilters,
  type UsersFilters,
} from "@/Admin/usersFilters";

// Both the user detail screen (`?user=<userId>`) and the Usuarias filters live in the query
// string of the CURRENT admin page, so the detail opens from the dashboard and from the list
// without a dedicated route, and going back never loses the list's filters.

export const USER_PARAM = "user";

const OPENED_FROM_LIST = "openedFromList";

// `state` for the row links that open a user.
export const OPEN_USER_STATE = { [OPENED_FROM_LIST]: true };

function toHref(path: string, params: URLSearchParams): string {
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export function useSelectedUser() {
  const [path, navigate] = useLocation();
  const search = useSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const userId = params.get(USER_PARAM);

  const hrefFor = useCallback(
    (id: string) => {
      const next = new URLSearchParams(params);
      next.set(USER_PARAM, id);
      return toHref(path, next);
    },
    [path, params],
  );

  // A detail opened from a list goes back in history, so the browser's Back button never
  // finds a duplicate entry; a deep link has no list behind it and just drops `?user`.
  const close = useCallback(() => {
    if (window.history.state?.[OPENED_FROM_LIST]) {
      window.history.back();
      return;
    }
    const next = new URLSearchParams(params);
    next.delete(USER_PARAM);
    navigate(toHref(path, next), { replace: true });
  }, [path, params, navigate]);

  return { userId, hrefFor, close };
}

export function useUsersFilters() {
  const [path, navigate] = useLocation();
  const search = useSearch();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const filters = useMemo(() => parseUsersFilters(params), [params]);

  // Any change resets to page 1 unless the caller sets the page itself. `replace` keeps the
  // history clean: typing in the search box must not add one entry per keystroke.
  const setFilters = useCallback(
    (partial: Partial<UsersFilters>) => {
      const next = new URLSearchParams(
        filtersToParams({ ...filters, page: 1, ...partial }),
      );
      const user = params.get(USER_PARAM);
      if (user) next.set(USER_PARAM, user);
      navigate(toHref(path, next), { replace: true });
    },
    [filters, params, path, navigate],
  );

  const clearFilters = useCallback(
    () =>
      setFilters({
        search: DEFAULT_FILTERS.search,
        plan: DEFAULT_FILTERS.plan,
        stage: DEFAULT_FILTERS.stage,
        activity: DEFAULT_FILTERS.activity,
      }),
    [setFilters],
  );

  return { filters, setFilters, clearFilters };
}
