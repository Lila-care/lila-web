import { fetchUsers } from "@/api/users";
import { useAdminResource } from "@/Admin/useAdminResource";

export const RECENT_USERS_LIMIT = 8;

// The latest sign-ups: `/users/recent` ranks by activity too, so the paginated list is used.
async function loadLatestSignups(token: string, signal: AbortSignal) {
  const page = await fetchUsers(
    token,
    { sort: "createdAt", order: "desc", page: 1, limit: RECENT_USERS_LIMIT },
    signal,
  );
  return page.data;
}

export function useRecentUsers() {
  return useAdminResource(
    loadLatestSignups,
    "No pudimos cargar las usuarias recientes.",
  );
}
