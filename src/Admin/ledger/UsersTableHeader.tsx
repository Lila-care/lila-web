import {
  USERS_TABLE_COLUMNS,
  USERS_TABLE_MIN_WIDTH,
} from "@/Admin/ledger/ledgerColumns";

const HEADINGS = [
  "Usuaria",
  "Estado",
  "Onboarding",
  "Adherencia",
  "Última actividad",
  "Contacto",
];

// Figma Tabla/Encabezado (1212:3): radius 10 on surface/muted, 11px semibold uppercase with
// 0.44px tracking. Static labels; the columns line up with `UsersTableRow`.
export function UsersTableHeader() {
  return (
    <div
      className={`type-table-head grid ${USERS_TABLE_COLUMNS} ${USERS_TABLE_MIN_WIDTH} h-11 items-center gap-x-3 rounded-md bg-surface-muted px-4 text-text-secondary`}
      data-testid="users-table-header"
    >
      {HEADINGS.map((heading) => (
        <span key={heading}>{heading}</span>
      ))}
      <span aria-hidden="true" />
    </div>
  );
}
