import { formatCount, formatCurrency } from "@/Admin/dashboardFormat";
import { describePromo } from "@/Admin/plansFormat";
import type { PlanTableRow } from "@/Admin/planRows";
import { LedgerButton } from "@/Admin/ledger/LedgerButton";
import { AdminTableHeader, StackedRow } from "@/Admin/ledger/AdminTable";
import {
  PLANS_TABLE_COLUMNS,
  ROW_BORDER_CLASS,
  rowCellsClass,
} from "@/Admin/ledger/adminColumns";
import { StatusDot } from "@/Admin/ledger/StatusDot";

// An active `static` discount strikes the original price above the promo price, with the
// discount itself underneath — `custom` (code) discounts never reach here, see resolvePlanPromo.
function Price({ row }: { row: PlanTableRow }) {
  const promo = row.plan?.promo;
  if (!promo) return <span>{row.price}</span>;
  return (
    <span
      className="flex min-w-0 flex-col gap-0.5"
      data-testid={`plan-price-promo-${row.id}`}
    >
      <span className="type-admin-caption text-text-secondary line-through">
        {formatCurrency(promo.originalAmountInCents)}
      </span>
      <span>{formatCurrency(promo.finalAmountInCents)}</span>
      <span className="type-admin-caption text-text-secondary">
        {describePromo(promo)}
      </span>
    </span>
  );
}

function EditButton({
  row,
  onEdit,
  testId,
}: {
  row: PlanTableRow;
  onEdit: (planId: string) => void;
  testId: string;
}) {
  return (
    <LedgerButton
      tone="lilac"
      onClick={() => onEdit(row.id)}
      aria-label={`Editar plan ${row.name}`}
      data-testid={testId}
    >
      Editar
    </LedgerButton>
  );
}

interface PlanTableItemProps {
  row: PlanTableRow;
  onEdit: (planId: string) => void;
}

function PlanTableItem({ row, onEdit }: PlanTableItemProps) {
  const users = row.users === null ? "—" : formatCount(row.users);
  const status = (
    <StatusDot tone={row.active ? "success" : "neutral"}>
      {row.active ? "Activo" : "Inactivo"}
    </StatusDot>
  );

  return (
    <li className={ROW_BORDER_CLASS} data-testid={`plan-row-${row.id}`}>
      <div className="flex items-center gap-3 xl:hidden">
        <StackedRow
          title={row.name}
          aside={<Price row={row} />}
          summary={
            <>
              {status}
              <span>
                {row.billing} · Usuarias: {users}
              </span>
            </>
          }
        />
        {row.plan && (
          <EditButton
            row={row}
            onEdit={onEdit}
            testId={`plan-edit-mobile-${row.id}`}
          />
        )}
      </div>
      <div className={rowCellsClass(PLANS_TABLE_COLUMNS)}>
        <span className="type-admin-label min-w-0 break-words text-text-primary">
          {row.name}
        </span>
        <span className="type-admin-body text-text-primary">
          <Price row={row} />
        </span>
        <span className="type-admin-body text-text-secondary">
          {row.billing}
        </span>
        <span className="type-admin-body text-text-primary">{users}</span>
        <span className="type-admin-body text-text-primary">{status}</span>
        <span>
          {row.plan && (
            <EditButton
              row={row}
              onEdit={onEdit}
              testId={`plan-edit-${row.id}`}
            />
          )}
        </span>
      </div>
    </li>
  );
}

interface PlansLedgerProps {
  rows: PlanTableRow[];
  onEdit: (planId: string) => void;
}

export function PlansLedger({ rows, onEdit }: PlansLedgerProps) {
  return (
    <div className="min-w-0">
      <AdminTableHeader columnsClass={PLANS_TABLE_COLUMNS}>
        <span>Plan</span>
        <span>Precio</span>
        <span>Cobro</span>
        <span>Usuarias</span>
        <span>Estado</span>
        <span className="sr-only">Acciones</span>
      </AdminTableHeader>
      <ul>
        {rows.map((row) => (
          <PlanTableItem key={row.id} row={row} onEdit={onEdit} />
        ))}
      </ul>
    </div>
  );
}
