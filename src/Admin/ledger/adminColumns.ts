import { cn } from "@lila-care/design-system";

// Grid templates shared by each admin table's header and rows so the columns line up. The
// 1440 widths are the Figma ones; between `xl` and 1440 the fixed columns shrink.
// Kept out of the component files so react-refresh keeps them component-only.

// Usuaria (flex) | Plan 200 | Última actividad 200 | chevron 24.
export const RECENT_USERS_TABLE_COLUMNS =
  "grid-cols-[minmax(0,1fr)_12.5rem_12.5rem_1.5rem]";

// Usuaria (flex) | Plan 150 | Etapa 240 | Registrada 120 | Última actividad 140 | chevron 24.
export const USERS_TABLE_COLUMNS =
  "grid-cols-[minmax(0,1fr)_8rem_14rem_6rem_7.5rem_1.5rem] min-[1440px]:grid-cols-[minmax(0,1fr)_9.375rem_15rem_7.5rem_8.75rem_1.5rem]";

// Plan (flex) | Precio 150 | Cobro 230 | Usuarias 100 | Estado 120 | acción 100.
export const PLANS_TABLE_COLUMNS =
  "grid-cols-[minmax(0,1fr)_8rem_12rem_5rem_6rem_5rem] min-[1440px]:grid-cols-[minmax(0,1fr)_9.375rem_14.375rem_6.25rem_7.5rem_6.25rem]";

// Fecha 130 | Usuaria (flex) | Plan 130 | Monto 120 | Método 170 | Estado 140.
export const PAYMENTS_TABLE_COLUMNS =
  "grid-cols-[6.5rem_minmax(0,1fr)_7rem_6.5rem_9.5rem_7rem] min-[1440px]:grid-cols-[8.125rem_minmax(0,1fr)_8.125rem_7.5rem_10.625rem_8.75rem]";

// Fecha 140 | Concepto (flex) | Monto 120 | Método 180 | Estado 140.
export const USER_PAYMENTS_TABLE_COLUMNS =
  "grid-cols-[6.5rem_minmax(0,1fr)_6.5rem_10rem_7rem] min-[1440px]:grid-cols-[8.75rem_minmax(0,1fr)_7.5rem_11.25rem_8.75rem]";

// Grid cells of a row, from `xl`.
export function rowCellsClass(columnsClass: string): string {
  return cn(
    "hidden items-center gap-4 px-3 py-3.5 text-center xl:grid",
    columnsClass,
  );
}

export const ROW_BORDER_CLASS = "border-b border-admin-divider last:border-b-0";
