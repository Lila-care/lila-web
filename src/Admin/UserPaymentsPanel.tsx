import type { UserPaymentDto } from "@/api/users";
import {
  describePaymentConcept,
  describePaymentSource,
} from "@/Admin/userDetailFormat";
import { PAYMENT_STATUS } from "@/Admin/paymentsFormat";
import { formatCurrency } from "@/Admin/dashboardFormat";
import { formatBogotaDate } from "@/Admin/bogotaDate";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { AdminTableHeader, StackedRow } from "@/Admin/ledger/AdminTable";
import {
  ROW_BORDER_CLASS,
  rowCellsClass,
  USER_PAYMENTS_TABLE_COLUMNS,
} from "@/Admin/ledger/adminColumns";
import { StatusDot } from "@/Admin/ledger/StatusDot";

function UserPaymentRow({ payment }: { payment: UserPaymentDto }) {
  const date = formatBogotaDate(payment.createdAt);
  const concept = describePaymentConcept(payment);
  const amount = formatCurrency(payment.amountInCents);
  const method = describePaymentSource(payment);
  const { label, tone } = PAYMENT_STATUS[payment.status];
  const status = <StatusDot tone={tone}>{label}</StatusDot>;

  return (
    <li className={ROW_BORDER_CLASS} data-testid="user-payment-row">
      <StackedRow
        title={concept}
        aside={amount}
        summary={
          <>
            {status}
            <span>
              {date} · {method}
            </span>
          </>
        }
      />
      <div className={rowCellsClass(USER_PAYMENTS_TABLE_COLUMNS)}>
        <span className="type-admin-body text-text-secondary">{date}</span>
        <span className="type-admin-label min-w-0 break-words text-text-primary">
          {concept}
        </span>
        <span className="type-admin-body text-text-primary">{amount}</span>
        <span className="type-admin-body text-text-primary">{method}</span>
        <span className="type-admin-body text-text-primary">{status}</span>
      </div>
    </li>
  );
}

export function UserPaymentsPanel({
  payments,
}: {
  payments: UserPaymentDto[];
}) {
  return (
    <AdminPanel
      id="user-payments"
      title="Historial de pagos"
      className="pt-6 pb-2"
      testId="user-payments-panel"
    >
      <div className="min-w-0 pt-4">
        {payments.length === 0 ? (
          <p
            className="type-admin-body pb-4 text-text-secondary"
            data-testid="user-payments-empty"
          >
            Todavía no tiene pagos registrados.
          </p>
        ) : (
          <>
            <AdminTableHeader columnsClass={USER_PAYMENTS_TABLE_COLUMNS}>
              <span>Fecha</span>
              <span>Concepto</span>
              <span>Monto</span>
              <span>Método</span>
              <span>Estado</span>
            </AdminTableHeader>
            <ul>
              {payments.map((payment) => (
                <UserPaymentRow key={payment.transactionId} payment={payment} />
              ))}
            </ul>
          </>
        )}
      </div>
    </AdminPanel>
  );
}
