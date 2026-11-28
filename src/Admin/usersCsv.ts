import { fetchUsersExport } from "@/api/users";
import {
  describeStage,
  describeUserEmail,
  describeUserPlan,
} from "@/Admin/usersFormat";
import { toBogotaDateInputValue } from "@/Admin/bogotaDate";
import { toUsersQuery, type UsersFilters } from "@/Admin/usersFilters";
import type { CsvData } from "@/Admin/useCsvExport";

const HEADERS = ["Correo", "Plan", "Etapa", "Registrada", "Última actividad"];

// Every row matching the current filters, not just the page on screen.
export async function loadUsersCsv(
  token: string,
  filters: UsersFilters,
): Promise<CsvData> {
  const users = await fetchUsersExport(token, toUsersQuery(filters));
  return {
    headers: HEADERS,
    rows: users.map((user) => [
      describeUserEmail(user),
      describeUserPlan(user),
      describeStage(user),
      toBogotaDateInputValue(user.createdAt),
      user.lastActivityAt ? toBogotaDateInputValue(user.lastActivityAt) : "",
    ]),
  };
}
