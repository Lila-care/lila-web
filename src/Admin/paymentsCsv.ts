import { fetchAllPayments } from "@/api/payments";
import {
  describePayer,
  formatPaymentMethod,
  PAYMENT_STATUS,
} from "@/Admin/paymentsFormat";
import { toBogotaDateInputValue } from "@/Admin/bogotaDate";
import type { CsvData } from "@/Admin/useCsvExport";

const HEADERS = [
  "Fecha",
  "Usuaria",
  "Plan",
  "Monto (COP)",
  "Método",
  "Estado",
  "Transacción",
];

export async function loadPaymentsCsv(token: string): Promise<CsvData> {
  const payments = await fetchAllPayments(token);
  return {
    headers: HEADERS,
    rows: payments.map((payment) => [
      toBogotaDateInputValue(payment.createdAt),
      describePayer(payment),
      payment.planName,
      payment.amountInCents / 100,
      formatPaymentMethod(payment.paymentMethod),
      PAYMENT_STATUS[payment.status].label,
      payment.transactionId,
    ]),
  };
}
