import type { SortOrder, UsersSortKey } from "@/api/users";
import type { SelectFilterOption } from "@/Admin/ledger/SelectFilter";

export function sortValue(sort: UsersSortKey, order: SortOrder): string {
  return `${sort}:${order}`;
}

// Every sort key the list supported before the redesign stays reachable (the table headers
// are static labels in the Figma frame, so the order is picked here).
export const SORT_OPTIONS: SelectFilterOption[] = [
  { value: "createdAt:desc", label: "Registro: más recientes" },
  { value: "createdAt:asc", label: "Registro: más antiguas" },
  { value: "lastActivityAt:desc", label: "Última actividad: más reciente" },
  { value: "lastActivityAt:asc", label: "Última actividad: más antigua" },
  { value: "email:asc", label: "Correo: A → Z" },
  { value: "email:desc", label: "Correo: Z → A" },
  { value: "conversations:desc", label: "Más conversaciones" },
  { value: "cycleReports:desc", label: "Más registros de ciclo" },
  { value: "stage:asc", label: "Etapa" },
];

const SORT_DESCRIPTIONS: Record<UsersSortKey, [asc: string, desc: string]> = {
  createdAt: ["fecha de registro (más antiguas primero)", "fecha de registro (más recientes primero)"],
  lastActivityAt: ["días sin actividad (mayor primero)", "última actividad (más reciente primero)"],
  email: ["correo (A → Z)", "correo (Z → A)"],
  conversations: ["conversaciones (menos primero)", "conversaciones (más primero)"],
  cycleReports: ["registros de ciclo (menos primero)", "registros de ciclo (más primero)"],
  stage: ["etapa", "etapa (inversa)"],
};

export function describeSort(sort: UsersSortKey, order: SortOrder): string {
  return SORT_DESCRIPTIONS[sort][order === "asc" ? 0 : 1];
}
