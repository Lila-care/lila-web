// Grid templates shared by a ledger's header and its rows so the columns always line up.
// Kept out of the component files so react-refresh keeps them component-only.

// Gestión de Planes (Figma, 1116px content at 1440): stacked list below `lg`; from `lg` the
// Figma column widths become fr ratios so the ledger scales down instead of overflowing.
// Plan 220 | Código 200 | Valor 140 | Vigencia 200 | Estado 160 | Acciones 196.
export const DISCOUNTS_LEDGER_COLUMNS =
  "lg:grid-cols-[minmax(0,220fr)_minmax(0,200fr)_minmax(0,140fr)_minmax(0,200fr)_minmax(0,160fr)_minmax(0,196fr)]";

// Email 340 | Plan 200 | Estado 160 | Vence 200 | Origen 216.
export const SUBSCRIBERS_LEDGER_COLUMNS =
  "lg:grid-cols-[minmax(0,340fr)_minmax(0,200fr)_minmax(0,160fr)_minmax(0,200fr)_minmax(0,216fr)]";
