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
// 0.44px tracking. Static labels; the columns line up with `UsersTableRow`. It is hidden from
// assistive tech on purpose: each row is one link and carries its own "Estado: …" labels, so a
// table/columnheader role here would announce a table whose rows are not cells.
export function UsersTableHeader() {
  return (
    <div
      className={`type-table-head grid w-fit ${USERS_TABLE_COLUMNS} ${USERS_TABLE_MIN_WIDTH} h-11 items-center rounded-md bg-surface-muted px-4 text-text-secondary`}
      aria-hidden="true"
      data-testid="users-table-header"
    >
      {HEADINGS.map((heading) => (
        <span key={heading}>{heading}</span>
      ))}
      <span aria-hidden="true" />
    </div>
  );
}
