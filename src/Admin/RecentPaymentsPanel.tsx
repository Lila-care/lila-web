import { useRecentPayments } from "@/Admin/useBilling";
import type { PaymentListItemDto } from "@/api/payments";
import {
  describePayer,
  formatPaymentMethod,
  PAYMENT_STATUS,
} from "@/Admin/paymentsFormat";
import { formatCurrency } from "@/Admin/dashboardFormat";
import { formatBogotaDate } from "@/Admin/bogotaDate";
import { AdminPanel } from "@/Admin/ledger/AdminPanel";
import { AdminTableHeader, StackedRow } from "@/Admin/ledger/AdminTable";
import {
  PAYMENTS_TABLE_COLUMNS,
  ROW_BORDER_CLASS,
  rowCellsClass,
} from "@/Admin/ledger/adminColumns";
import { StatusDot } from "@/Admin/ledger/StatusDot";
import { LedgerSkeleton } from "@/Admin/ledger/LedgerSkeleton";
import { LedgerError } from "@/Admin/ledger/LedgerError";

function PaymentRow({ payment }: { payment: PaymentListItemDto }) {
  const date = formatBogotaDate(payment.createdAt);
  const payer = describePayer(payment);
  const amount = formatCurrency(payment.amountInCents);
  const method = formatPaymentMethod(payment.paymentMethod);
  const { label, tone } = PAYMENT_STATUS[payment.status];
  const status = <StatusDot tone={tone}>{label}</StatusDot>;

  return (
    <li className={ROW_BORDER_CLASS} data-testid="payment-row">
      <StackedRow
        title={payer}
        aside={amount}
        summary={
          <>
            {status}
            <span>
              {date} · {payment.planName} · {method}
            </span>
          </>
        }
      />
      <div className={rowCellsClass(PAYMENTS_TABLE_COLUMNS)}>
        <span className="type-admin-body text-text-secondary">{date}</span>
        <span className="type-admin-label min-w-0 break-words text-text-primary">
          {payer}
        </span>
        <span className="type-admin-body text-text-primary">
          {payment.planName}
        </span>
        <span className="type-admin-body text-text-primary">{amount}</span>
        <span className="type-admin-body text-text-secondary">{method}</span>
        <span className="type-admin-body text-text-primary">{status}</span>
      </div>
    </li>
  );
}

function PaymentsTable({ payments }: { payments: PaymentListItemDto[] }) {
  if (payments.length === 0) {
    return (
      <p
        className="type-admin-body py-4 text-text-secondary"
        data-testid="payments-empty"
      >
        Todavía no hay pagos registrados.
      </p>
    );
  }
  return (
    <>
      <AdminTableHeader columnsClass={PAYMENTS_TABLE_COLUMNS}>
        <span>Fecha</span>
        <span>Usuaria</span>
        <span>Plan</span>
        <span>Monto</span>
        <span>Método</span>
        <span>Estado</span>
      </AdminTableHeader>
      <ul>
        {payments.map((payment) => (
          <PaymentRow key={payment.transactionId} payment={payment} />
        ))}
      </ul>
    </>
  );
}

export function RecentPaymentsPanel() {
  const { data, loading, error, refetch } = useRecentPayments();

  return (
    <AdminPanel
      id="payments"
      title="Pagos recientes"
      subtitle="Cobros procesados con Wompi"
      className="pt-6 pb-2"
      testId="payments-panel"
    >
      <div className="min-w-0 pt-4">
        {loading && <LedgerSkeleton rows={5} testId="payments-loading" />}
        {!loading && error && (
          <LedgerError
            message={error}
            onRetry={refetch}
            testId="payments-error"
          />
        )}
        {!loading && !error && data && <PaymentsTable payments={data.items} />}
      </div>
    </AdminPanel>
  );
}
